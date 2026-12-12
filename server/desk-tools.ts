import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative } from "node:path";
import type { SDKCustomTool, SDKCustomToolResult, SDKJsonValue } from "@cursor/sdk";
import * as z from "zod/v4";
import { findRepoRoot, postPath } from "../bot/lib/post-file.ts";

const deskStatus = z.enum([
  "planning",
  "drafting",
  "editing",
  "awaiting_confirmation",
  "confirmed",
]);

const deskStateSchema = z.object({
  topic: z.string(),
  audience: z.string(),
  angle: z.string(),
  length: z.string(),
  status: deskStatus,
  research: z.string(),
  outline: z.string(),
  draft: z.string(),
  review: z.string(),
  revisionRound: z.number().int().min(0),
  editorReady: z.boolean(),
  confirmed: z.boolean(),
});

export type DeskState = z.infer<typeof deskStateSchema>;

const deskJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    topic: { type: "string" },
    audience: { type: "string" },
    angle: { type: "string" },
    length: { type: "string" },
    status: {
      type: "string",
      enum: [
        "planning",
        "drafting",
        "editing",
        "awaiting_confirmation",
        "confirmed",
      ],
    },
    research: { type: "string" },
    outline: { type: "string" },
    draft: { type: "string" },
    review: { type: "string" },
    revisionRound: { type: "integer", minimum: 0 },
    editorReady: { type: "boolean" },
    confirmed: { type: "boolean" },
  },
  required: [
    "topic",
    "audience",
    "angle",
    "length",
    "status",
    "research",
    "outline",
    "draft",
    "review",
    "revisionRound",
    "editorReady",
    "confirmed",
  ],
};

function toolSchema(schema: Record<string, SDKJsonValue>): Record<string, SDKJsonValue> {
  return schema;
}

export function createDeskTools(
  workspace: string,
  getDesk: () => DeskState | null,
  setDesk: (desk: DeskState) => void,
): Record<string, SDKCustomTool> {
  return {
    load_desk: {
      description:
        "Load the blog desk snapshot for this conversation. Call it at the start of a follow-up turn before deciding the next specialist. Returns found false when this conversation has no saved desk yet.",
      inputSchema: toolSchema({
        type: "object",
        additionalProperties: false,
        properties: {},
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      execute() {
        const desk = getDesk();
        if (!desk) {
          return { found: false, desk: null };
        }
        return { found: true, desk };
      },
    },
    save_desk: {
      description:
        "Save the current blog desk snapshot for this conversation. Call it after the brief, after each specialist result, and before asking the user to confirm. This stores session state. It does not publish the post.",
      inputSchema: toolSchema(deskJsonSchema),
      annotations: { idempotentHint: true },
      async execute(args): Promise<SDKCustomToolResult> {
        const parsed = deskStateSchema.safeParse(args);
        if (!parsed.success) {
          return { saved: false, error: "Invalid desk snapshot." };
        }
        setDesk(parsed.data);
        const filePath = `${workspace}/desk/state.json`;
        await mkdir(dirname(filePath), { recursive: true });
        await writeFile(filePath, `${JSON.stringify(parsed.data, null, 2)}\n`, "utf8");
        return { saved: true, status: parsed.data.status };
      },
    },
    save_post: {
      description:
        "Save the confirmed blog post as a Markdown file in the repository the agent was started from. Call this only after the user confirms the post. It writes posts/<title-slug>.md and does not publish the post.",
      inputSchema: toolSchema({
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", minLength: 1 },
          markdown: { type: "string", minLength: 1 },
        },
        required: ["title", "markdown"],
      }),
      async execute(args): Promise<SDKCustomToolResult> {
        const parsed = z
          .object({
            title: z.string().min(1),
            markdown: z.string().min(1),
          })
          .safeParse(args);
        if (!parsed.success) {
          return { saved: false, error: "A confirmed post needs a title and markdown." };
        }
        const repoRoot = findRepoRoot(workspace);
        const filePath = postPath(repoRoot, parsed.data.title);
        const body = parsed.data.markdown.endsWith("\n")
          ? parsed.data.markdown
          : `${parsed.data.markdown}\n`;
        await mkdir(dirname(filePath), { recursive: true });
        await writeFile(filePath, body, "utf8");
        return {
          saved: true,
          path: relative(repoRoot, filePath),
        };
      },
    },
  };
}
