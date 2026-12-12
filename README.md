# Blog desk

Blog desk turns a topic into a blog post that is ready to publish. You chat with one orchestrator. It coordinates three senior specialists:

- **Senior Research Specialist** researches the topic and writes the outline.
- **Senior Writer** drafts the post and revises it from editor notes.
- **Senior Editor** reviews the draft until it is ready, or until two revision rounds are done.

A clear topic is meant to finish in one conversation. Research is capped at a few searches and page reads, and the editor returns only the blocking notes that matter.

The orchestrator decides questions it can settle from the brief. It asks you only when the answer would change the post. It shows you each handoff. The last step is the post and a request for you to confirm it. After you confirm, the post is saved as `posts/<title>.md` in the repository you started the agent from. Nothing is published.

A web app can come later. This version is an Agent SDK agent. You use it in the agent playground.

## Defaults

If you only give a topic, the desk uses a general technical audience, a practical explainer, and about 800 to 1100 words. Say a different audience, angle, or length when you want one.

## Run it locally

Node 22.13 or newer. Use Node, not Bun.

```bash
npm install
npx @grok/agent-sdk login
npx @grok/agent-sdk dev
```

Open the playground URL the dev server prints. Send a topic, for example: "Write a practical post on how a small team should review pull requests."

Model turns need a Cursor credential. Static checks do not:

```bash
npx @grok/agent-sdk validate --dir .
npx @grok/agent-sdk info --dir . --json
npx @grok/agent-sdk tool call load_desk --dir . --input '{}'
npx @grok/agent-sdk eval --dir . --list
npm run check
```

## Deploy

Commit and push the project, then deploy the pushed branch from your own terminal:

```bash
npx @grok/agent-sdk validate --dir .
npx @grok/agent-sdk deploy --dir . --dry-run
npx @grok/agent-sdk deploy --dir .
```

The first deploy prints an alias token once. Save it in a password manager. Manage the deployment from the deployed-agents dashboard.

## Layout

- `bot/instructions.md` is the orchestrator.
- `bot/subagents/planner`, `writer`, and `editor` are the Senior Research Specialist, Senior Writer, and Senior Editor.
- `bot/tools/save_desk.ts` and `load_desk.ts` keep the brief, research, draft, and review for the conversation.
- `bot/tools/save_post.ts` writes the confirmed post to `posts/<title>.md` in the repository you started the agent from.
