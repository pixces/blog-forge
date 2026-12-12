import { defineTool } from "@grok/agent-sdk/tools";
import { deskKey, deskStateSchema } from "../lib/desk.js";

export default defineTool({
  description:
    "Save the current blog desk snapshot for this conversation. Call it after the brief, after each specialist result, and before asking the user to confirm. This stores session state. It does not publish the post.",
  inputSchema: deskStateSchema,
  effect: "idempotent",
  dryRunResult: (input) => ({ saved: true, status: input.status, stubbed: true }),
  async execute(input, ctx) {
    await ctx.host.kv.put(deskKey(ctx.session.id), input);
    return { saved: true, status: input.status };
  },
});
