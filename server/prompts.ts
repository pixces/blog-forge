import { readFile } from "node:fs/promises";
import { join } from "node:path";

export interface DeskPrompts {
  orchestrator: string;
  planner: string;
  writer: string;
  editor: string;
}

export async function loadDeskPrompts(root: string): Promise<DeskPrompts> {
  const [orchestrator, planner, writer, editor] = await Promise.all([
    readFile(join(root, "bot/instructions.md"), "utf8"),
    readFile(join(root, "bot/subagents/planner/instructions.md"), "utf8"),
    readFile(join(root, "bot/subagents/writer/instructions.md"), "utf8"),
    readFile(join(root, "bot/subagents/editor/instructions.md"), "utf8"),
  ]);
  return { orchestrator, planner, writer, editor };
}

export function deskTurnMessage(instructions: string, userText: string): string {
  return [
    "Follow the blog desk instructions below for this turn.",
    "The visitor authenticated with their own model key. That key is not in the workspace, the environment, or any file. Do not look for it, request it, or include it in a reply or a file.",
    "",
    instructions.trim(),
    "",
    "Visitor message:",
    userText.trim(),
  ].join("\n");
}
