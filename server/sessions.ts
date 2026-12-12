import { mkdir } from "node:fs/promises";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { join } from "node:path";
import { Agent, CursorAgentError, type ModelSelection, type SDKAgent } from "@cursor/sdk";
import { createDeskTools, type DeskState } from "./desk-tools.ts";
import { deskTurnMessage, type DeskPrompts } from "./prompts.ts";
import { redactSecret } from "./redact.ts";

const deskTools = [
  "task",
  "read",
  "edit",
  "grep",
  "glob",
  "ls",
  "webSearch",
  "webFetch",
  "askQuestion",
  "mcp",
] as const;

export interface StreamEvent {
  event: "session" | "text" | "tool" | "status" | "done" | "error";
  data: Record<string, string>;
}

interface DeskSession {
  id: string;
  keyHash: Buffer;
  agent: SDKAgent;
  busy: boolean;
  desk: DeskState | null;
}

function hashKey(apiKey: string): Buffer {
  return createHash("sha256").update(apiKey).digest();
}

function sameKey(left: Buffer, right: Buffer): boolean {
  return left.length === right.length && timingSafeEqual(left, right);
}

function modelSelection(modelId: string): ModelSelection {
  if (modelId === "grok-4.7") {
    return {
      id: "grok-4.7",
      params: [
        { id: "reasoning_effort", value: "high" },
        { id: "fast", value: "true" },
      ],
    };
  }
  return { id: modelId };
}

export class DeskSessions {
  private readonly sessions = new Map<string, DeskSession>();
  private readonly root: string;
  private readonly prompts: DeskPrompts;

  constructor(root: string, prompts: DeskPrompts) {
    this.root = root;
    this.prompts = prompts;
  }

  async run(input: {
    apiKey: string;
    message: string;
    modelId: string;
    sessionId?: string;
    signal: AbortSignal;
    emit: (event: StreamEvent) => void;
  }): Promise<void> {
    const session = await this.claim(input.apiKey, input.modelId, input.sessionId);
    input.emit({ event: "session", data: { sessionId: session.id } });
    const secret = input.apiKey;
    try {
      const run = await session.agent.send(
        deskTurnMessage(this.prompts.orchestrator, input.message),
        { model: modelSelection(input.modelId) },
      );
      const onAbort = () => {
        if (run.supports("cancel")) {
          void run.cancel();
        }
      };
      if (input.signal.aborted) {
        onAbort();
      } else {
        input.signal.addEventListener("abort", onAbort, { once: true });
      }

      let sent = "";
      for await (const message of run.stream()) {
        if (message.type === "assistant") {
          for (const block of message.message.content) {
            if (block.type !== "text" || block.text.length === 0) {
              continue;
            }
            const clean = redactSecret(block.text, secret);
            if (clean.startsWith(sent)) {
              const delta = clean.slice(sent.length);
              sent = clean;
              if (delta.length > 0) {
                input.emit({ event: "text", data: { text: delta } });
              }
            } else {
              sent += clean;
              input.emit({ event: "text", data: { text: clean } });
            }
          }
        } else if (message.type === "tool_call" && message.status === "completed") {
          input.emit({
            event: "tool",
            data: { name: message.name, status: message.status },
          });
        } else if (message.type === "task" && message.text) {
          input.emit({
            event: "status",
            data: { text: redactSecret(message.text, secret) },
          });
        }
      }

      const result = await run.wait();
      if (result.status === "error") {
        input.emit({
          event: "error",
          data: { message: "The desk run failed before it finished." },
        });
      }
      input.emit({ event: "done", data: { status: result.status } });
    } catch (error) {
      const message =
        error instanceof CursorAgentError
          ? redactSecret(error.message, secret)
          : "The desk could not start a turn with that model key.";
      input.emit({ event: "error", data: { message } });
      input.emit({ event: "done", data: { status: "error" } });
    } finally {
      session.busy = false;
    }
  }

  private async claim(
    apiKey: string,
    modelId: string,
    sessionId: string | undefined,
  ): Promise<DeskSession> {
    if (sessionId !== undefined) {
      const existing = this.sessions.get(sessionId);
      if (!existing) {
        throw new SessionError(404, "This conversation is no longer on the server.");
      }
      if (!sameKey(existing.keyHash, hashKey(apiKey))) {
        throw new SessionError(
          403,
          "This conversation was started with a different model key.",
        );
      }
      if (existing.busy) {
        throw new SessionError(409, "This conversation is still working.");
      }
      existing.busy = true;
      return existing;
    }

    const id = `ses_${randomUUID()}`;
    const workspace = join(this.root, ".agent-serve", "web-sessions", id);
    await mkdir(join(workspace, "desk"), { recursive: true });
    let desk: DeskState | null = null;
    const agent = await Agent.create({
      apiKey,
      name: "Blog desk",
      model: modelSelection(modelId),
      tools: [...deskTools],
      agents: {
        planner: {
          description:
            "Senior Research Specialist. Research a blog topic with a small source set and return a short outline, key points, and source notes. Use before the first draft.",
          prompt: this.prompts.planner,
          model: "inherit",
        },
        writer: {
          description:
            "Senior Writer. Draft or revise a blog post from the research outline, or from the editor notes the orchestrator selected. Use for the first draft and each revision.",
          prompt: this.prompts.writer,
          model: "inherit",
        },
        editor: {
          description:
            "Senior Editor. Review a blog draft against the research and the brief. Return ready, or at most four blocking notes. Use after each draft or revision.",
          prompt: this.prompts.editor,
          model: "inherit",
        },
      },
      local: {
        cwd: workspace,
        settingSources: [],
        customTools: createDeskTools(
          workspace,
          () => desk,
          (next) => {
            desk = next;
          },
        ),
      },
    });
    const session: DeskSession = {
      id,
      keyHash: hashKey(apiKey),
      agent,
      busy: true,
      get desk() {
        return desk;
      },
      set desk(next: DeskState | null) {
        desk = next;
      },
    };
    this.sessions.set(id, session);
    return session;
  }
}

export class SessionError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
