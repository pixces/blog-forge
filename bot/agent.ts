import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  name: "Blog desk",
  description:
    "Turns a topic into a publish-ready blog post by coordinating a Senior Research Specialist, a Senior Writer, and a Senior Editor.",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  tools: [
    "task",
    "read",
    "edit",
    "grep",
    "glob",
    "ls",
    "webSearch",
    "webFetch",
    "askQuestion",
  ],
});
