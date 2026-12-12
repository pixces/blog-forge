import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative } from "node:path";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { findRepoRoot, postPath, postSlug } from "../lib/post-file.js";

export default defineTool({
  description:
    "Save the confirmed blog post as a Markdown file in the repository the agent was started from. Call this only after the user confirms the post. It writes posts/<title-slug>.md and does not publish the post.",
  inputSchema: z.object({
    title: z.string().min(1),
    markdown: z.string().min(1),
  }),
  effect: "write",
  dryRunResult: ({ title }) => ({
    saved: false,
    path: `posts/${postSlug(title)}.md`,
    stubbed: true,
  }),
  async execute({ title, markdown }) {
    const repoRoot = findRepoRoot(process.cwd());
    const filePath = postPath(repoRoot, title);
    const body = markdown.endsWith("\n") ? markdown : `${markdown}\n`;
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, body, "utf8");
    return {
      saved: true,
      path: relative(repoRoot, filePath),
      repoRoot,
    };
  },
});
