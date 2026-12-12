import { defineEval, includes, satisfies } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke", "desk"],
  description: "A clear topic runs the planner, writer, and editor and asks the user to confirm the post.",
  timeoutMs: 900_000,
  cases: [
    {
      id: "topic",
      description: "A specific topic produces a post and a confirmation request.",
      async test(t) {
        await t.send(
          "Write a practical blog post on how a small team should review pull requests. Audience: engineering managers. Length: about 800 words.",
        );
        t.succeeded();
        t.calledSubagent("planner");
        t.calledSubagent("writer");
        t.calledSubagent("editor");
        t.calledTool("save_desk");
        t.notCalledTool("save_post");
        t.event("subagent.called");
        t.check(
          t.reply,
          satisfies(
            (reply) =>
              typeof reply === "string" &&
              /confirm/i.test(reply) &&
              /pull request/i.test(reply),
            "reply includes the post topic and asks the user to confirm",
          ),
        );
        t.check(t.reply, includes(/ready/i));
      },
    },
  ],
});
