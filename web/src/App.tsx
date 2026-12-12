import { useEffect, useRef, useState, type FormEvent } from "react";

const keyStorage = "blog-desk.model-key";
const modelStorage = "blog-desk.model-id";
const sessionStorageKey = "blog-desk.session-id";

interface Note {
  id: number;
  role: "user" | "assistant" | "status";
  text: string;
}

interface ChatEvent {
  event: string;
  data: Record<string, string>;
}

let noteId = 0;

function readStored(name: string): string {
  try {
    return sessionStorage.getItem(name) ?? "";
  } catch {
    return "";
  }
}

function writeStored(name: string, value: string): void {
  try {
    if (value.length === 0) {
      sessionStorage.removeItem(name);
    } else {
      sessionStorage.setItem(name, value);
    }
  } catch {
    // Private mode can reject storage. The key still lives in memory for this view.
  }
}

async function readEvents(
  response: Response,
  onEvent: (event: ChatEvent) => void,
): Promise<void> {
  const body = response.body;
  if (!body) {
    throw new Error("The desk returned an empty response.");
  }
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const eventLine = chunk.split("\n").find((line) => line.startsWith("event: "));
      const dataLine = chunk.split("\n").find((line) => line.startsWith("data: "));
      if (!eventLine || !dataLine) {
        continue;
      }
      const parsed: unknown = JSON.parse(dataLine.slice(6));
      if (parsed !== null && typeof parsed === "object") {
        onEvent({
          event: eventLine.slice(7).trim(),
          data: parsed as Record<string, string>,
        });
      }
    }
  }
}

export function App() {
  const [key, setKey] = useState(() => readStored(keyStorage));
  const [model, setModel] = useState(() => readStored(modelStorage) || "grok-4.7");
  const [unlocked, setUnlocked] = useState(() => readStored(keyStorage).length > 0);
  const [draftKey, setDraftKey] = useState("");
  const [sessionId, setSessionId] = useState(() => readStored(sessionStorageKey));
  const [notes, setNotes] = useState<Note[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [notes, busy]);

  function unlock(event: FormEvent) {
    event.preventDefault();
    const nextKey = draftKey.trim();
    const nextModel = model.trim() || "grok-4.7";
    if (nextKey.length < 8) {
      setError("Paste a model key from your own account.");
      return;
    }
    setKey(nextKey);
    setModel(nextModel);
    writeStored(keyStorage, nextKey);
    writeStored(modelStorage, nextModel);
    setDraftKey("");
    setUnlocked(true);
    setError("");
  }

  function forgetKey() {
    setKey("");
    setDraftKey("");
    setUnlocked(false);
    setSessionId("");
    setNotes([]);
    writeStored(keyStorage, "");
    writeStored(sessionStorageKey, "");
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (text.length === 0 || busy || key.length === 0) {
      return;
    }
    setMessage("");
    setError("");
    setBusy(true);
    const userNote: Note = { id: ++noteId, role: "user", text };
    const assistantId = ++noteId;
    setNotes((current) => [
      ...current,
      userNote,
      { id: assistantId, role: "assistant", text: "" },
    ]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          message: text,
          model,
          ...(sessionId.length > 0 ? { sessionId } : {}),
        }),
      });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const detail =
          payload !== null &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "The desk rejected the request.";
        throw new Error(detail);
      }
      await readEvents(response, (item) => {
        if (item.event === "session" && typeof item.data.sessionId === "string") {
          setSessionId(item.data.sessionId);
          writeStored(sessionStorageKey, item.data.sessionId);
        } else if (item.event === "text" && typeof item.data.text === "string") {
          setNotes((current) =>
            current.map((note) =>
              note.id === assistantId ? { ...note, text: note.text + item.data.text } : note,
            ),
          );
        } else if (item.event === "tool") {
          setNotes((current) => [
            ...current,
            {
              id: ++noteId,
              role: "status",
              text: `${item.data.name} ${item.data.status}`,
            },
          ]);
        } else if (item.event === "status" && item.data.text) {
          setNotes((current) => [
            ...current,
            { id: ++noteId, role: "status", text: item.data.text },
          ]);
        } else if (item.event === "error" && item.data.message) {
          setError(item.data.message);
        }
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The desk could not finish the turn.");
    } finally {
      setNotes((current) => current.filter((note) => note.role !== "assistant" || note.text.length > 0));
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="mast">
        <div className="mark" aria-hidden="true" />
        <div>
          <p className="eyebrow">Local desk</p>
          <h1>Blog desk</h1>
        </div>
        {unlocked ? (
          <button className="text-button" type="button" onClick={forgetKey}>
            Forget key
          </button>
        ) : null}
      </header>

      {unlocked ? (
        <main className="desk">
          <div className="thread" ref={threadRef}>
            {notes.length === 0 ? (
              <p className="empty">
                Give the desk a topic. A research specialist, a writer, and an editor will work
                through it, then ask you to confirm before the post is saved.
              </p>
            ) : (
              notes.map((note) => (
                <article key={note.id} className={`note ${note.role}`}>
                  <p className="role">
                    {note.role === "user" ? "You" : note.role === "assistant" ? "Desk" : "Handoff"}
                  </p>
                  <p>{note.text}</p>
                </article>
              ))
            )}
          </div>
          {error ? <p className="error">{error}</p> : null}
          <form className="composer" onSubmit={send}>
            <label htmlFor="message">Topic or reply</label>
            <textarea
              id="message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write a practical post on how a small team should review pull requests."
              rows={4}
              disabled={busy}
            />
            <button type="submit" disabled={busy || message.trim().length === 0}>
              {busy ? "Working" : "Send"}
            </button>
          </form>
        </main>
      ) : (
        <main className="gate">
          <form onSubmit={unlock}>
            <h2>Use your own model key</h2>
            <p>
              The desk calls the model with the key you paste here. It does not use the Cursor
              login saved on this computer, and it does not write the key into the repository.
            </p>
            <label htmlFor="model-key">Cursor API key</label>
            <input
              id="model-key"
              type="password"
              autoComplete="off"
              value={draftKey}
              onChange={(event) => setDraftKey(event.target.value)}
            />
            <label htmlFor="model-id">Model</label>
            <input
              id="model-id"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              spellCheck={false}
            />
            {error ? <p className="error">{error}</p> : null}
            <button type="submit">Open the desk</button>
          </form>
        </main>
      )}
    </div>
  );
}
