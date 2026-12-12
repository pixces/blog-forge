import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { CursorAgentError } from "@cursor/sdk";
import { loadDeskPrompts } from "./prompts.ts";
import { readBearer, redactSecret } from "./redact.ts";
import { DeskSessions, SessionError, type StreamEvent } from "./sessions.ts";

const port = 8787;
const host = "127.0.0.1";
const root = fileURLToPath(new URL("..", import.meta.url));
const modelIdPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

const prompts = await loadDeskPrompts(root);
const sessions = new DeskSessions(root, prompts);

function sendJson(res: ServerResponse, status: number, body: Record<string, string | boolean>): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 64 * 1024) {
        reject(new SessionError(413, "That message is too long."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function writeEvent(res: ServerResponse, event: StreamEvent, secret: string): void {
  const data = Object.fromEntries(
    Object.entries(event.data).map(([key, value]) => [key, redactSecret(value, secret)]),
  );
  res.write(`event: ${event.event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function handleChat(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const apiKey = readBearer(req.headers.authorization);
  if (apiKey === null) {
    sendJson(res, 401, {
      error: "Send your model key in the Authorization header.",
    });
    return;
  }

  let body: unknown;
  try {
    body = JSON.parse(await readBody(req));
  } catch (error) {
    if (error instanceof SessionError) {
      sendJson(res, error.status, { error: error.message });
      return;
    }
    sendJson(res, 400, { error: "Send a JSON body." });
    return;
  }

  if (body === null || typeof body !== "object") {
    sendJson(res, 400, { error: "Send a JSON object." });
    return;
  }
  const record = body as { message?: unknown; sessionId?: unknown; model?: unknown };
  if (typeof record.message !== "string" || record.message.trim().length === 0) {
    sendJson(res, 400, { error: "Include a message." });
    return;
  }
  if (record.sessionId !== undefined && typeof record.sessionId !== "string") {
    sendJson(res, 400, { error: "sessionId must be a string." });
    return;
  }
  const modelId = record.model === undefined ? "grok-4.7" : record.model;
  if (typeof modelId !== "string" || !modelIdPattern.test(modelId)) {
    sendJson(res, 400, { error: "model must be a model id." });
    return;
  }

  res.writeHead(200, {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-store",
    connection: "keep-alive",
  });

  const abort = new AbortController();
  res.on("close", () => abort.abort());
  try {
    await sessions.run({
      apiKey,
      message: record.message,
      modelId,
      sessionId: record.sessionId,
      signal: abort.signal,
      emit: (event) => writeEvent(res, event, apiKey),
    });
  } catch (error) {
    if (error instanceof SessionError) {
      writeEvent(res, { event: "error", data: { message: error.message } }, apiKey);
      writeEvent(res, { event: "done", data: { status: "error" } }, apiKey);
    } else if (error instanceof CursorAgentError) {
      writeEvent(
        res,
        { event: "error", data: { message: redactSecret(error.message, apiKey) } },
        apiKey,
      );
      writeEvent(res, { event: "done", data: { status: "error" } }, apiKey);
    } else {
      writeEvent(
        res,
        { event: "error", data: { message: "The desk could not start a turn with that model key." } },
        apiKey,
      );
      writeEvent(res, { event: "done", data: { status: "error" } }, apiKey);
    }
  } finally {
    res.end();
  }
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://${host}`);
  if (req.method === "GET" && url.pathname === "/api/health") {
    sendJson(res, 200, { ok: true });
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/chat") {
    void handleChat(req, res);
    return;
  }
  sendJson(res, 404, { error: "Not found." });
});

server.listen(port, host, () => {
  console.log(`Blog desk web API at http://${host}:${port}`);
});
