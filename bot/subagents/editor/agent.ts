import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  description:
    "Senior Editor. Review a blog draft against the research and the brief. Return ready, or at most four blocking notes. Use after each draft or revision.",
});
