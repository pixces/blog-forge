import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { deskKey, isDeskState } from "../lib/desk.js";

export default defineTool({
  description:
    "Load the blog desk snapshot for this conversation. Call it at the start of a follow-up turn before deciding the next specialist. Returns found false when this conversation has no saved desk yet.",
  inputSchema: z.object({}),
  effect: "read",
  async execute(_input, ctx) {
    const stored = await ctx.host.kv.get(deskKey(ctx.session.id));
    if (!isDeskState(stored)) {
      return { found: false, desk: null };
    }
    return { found: true, desk: stored };
  },
});
