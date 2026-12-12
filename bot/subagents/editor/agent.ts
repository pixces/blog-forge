import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  description:
    "Review a blog draft against the research and the brief. Return ready, or a short list of blocking notes for the writer. Use after each draft or revision.",
});
