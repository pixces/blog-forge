# From AI in the Loop to Humans in the Loop

For several years, the useful pattern was a model inside a workflow a person still ran. A copilot offered the next line. A chat window returned an answer. The person chose what to keep. Systems that plan, call tools, and act invert that arrangement. The person moves to supervision, exception handling, policy, evaluation, and accountability. Autonomy rises, and human judgment becomes more selective. The human role does not disappear. "AI in the loop," as this article uses the phrase, is a description of that earlier pattern, not a term from a standard.

## When the model was a step in the human's workflow

In a copilot or a chat assistant, the person is the operator. The model proposes text, code, or an answer. The person accepts it, edits it, or ignores it. Shared state does not change until the person acts. A completion in an editor, or a reply in chat, is still a proposal. Nothing is committed, sent, or paid because the model produced text. The model is a component of that workflow.

Barke, James, and Polikarpova (2023) watched 20 programmers use GitHub Copilot and described two modes. In acceleration, the programmer already knew the next step and treated the suggestion as a faster way to type it. One participant said, "I think of Copilot as an intelligent autocomplete." In exploration, the programmer was unsure and used suggestions to look at options. The study covers those 20 programmers, not every copilot user. A chat assistant other than Copilot follows the same contract.

## What changed when systems started acting

On 19 December 2024 Anthropic separated workflows, which follow code a developer wrote, from agents, which choose their own steps and tools from environmental feedback and can return to a person for judgment. The page now notes that the tooling around that post has changed; the distinction remains. OpenAI's guide, dated 15 January 2026, says agents accomplish tasks on the user's behalf. Chatbots that do not control the workflow, the guide says, are not agents.

ReAct, from Yao and colleagues (ICLR 2023), interleaves a reasoning trace with an action. The thought does not change the environment. The action does, and an observation comes back. Computer-use systems then clicked and typed, and at launch they still stopped for some sensitive steps. Anthropic's public beta of 22 October 2024 reported 14.9 percent on OSWorld, against human performance the company described as generally 70 to 75 percent, and Anthropic called the skill slow and error-prone. Google's Project Mariner, an early prototype introduced on 11 December 2024, acted only in the active tab, reported 83.5 percent on WebVoyager in a single-agent setup, was not always accurate and was slow, and asked before a purchase. OpenAI's computer-using agent, announced on 23 January 2025, scored 38.1 percent on OSWorld, against 72.4 percent for humans in its table, asked before logins and CAPTCHAs, and was described as early and not reliable in every scenario. Those are launch scores, not a current ranking.

On 13 June 2025 Anthropic described a lead agent that plans and spawns subagents to search in parallel, so the work is no longer one thread. METR's blog of 19 March 2025 and the NeurIPS 2025 paper define the 50 percent time horizon as the time a skilled human takes on tasks the agent finishes about half the time. The measure is task difficulty, not unattended runtime. In the 2025 snapshot the best models were near-perfect under about four minutes and succeeded less than 10 percent of the time past about four hours. The blog warns that some of its static figures are out of date.

## Human in the loop used to mean labeling. For agents it means oversight.

In machine-learning research, human-in-the-loop means a person inside training. Mosqueira-Rey and colleagues (2022) describe active learning as a setup in which "the system remains in control" and people, acting as oracles, label selected examples. The product of that loop is a better model, not a payment or a file write.

For an agent, the phrase means oversight of a side effect: pause, approve, escalate, watch, stop, or audit. EU AI Act Article 14, in the consolidated text as at 27 July 2026, applies to high-risk systems only. Oversight must be effective and commensurate with the risks, the autonomy, and the context of use. People assigned to it must be able to stay aware of automation bias, override the system, and stop it into a safe state. The article does not mandate one gate design, and it does not cover every agent.

Practical guides, including a 2026 Atlassian guide, also name three modes: approve before the action, watch and interrupt, or audit afterward. Those labels are usage, not law, and they are not applied consistently.

## Where the human stays, and how the handoff is set

A person stays before a hard-to-undo or external action: send, pay, delete, refund, purchase, or a production change. OpenAI's 2026 guide puts canceled orders, large refunds, and payments in that class. Keep a person for a high-stakes domain, missing context, a threshold the team has set, or a question of intent. Reversible, in-policy work can proceed, such as an allowed read, a draft, or a sandbox test.

Anthropic's example of 9 April 2026 allows a calendar read and requires approval before an invitation is sent. Anthropic writes that repeated prompts get tuned out, and that plan review shifts oversight from the individual step toward strategy. That review does not replace a gate on an out-of-plan send or payment.

Policy sits outside the model. The gate is the concrete action and its arguments. The model may propose the call. It does not authorize it. OpenAI's agent documentation pauses before the side effect, saves state, and resumes the same run after a person decides. New arguments require a new decision. The FINOS approval-gate control fails closed without that decision, and the agent cannot approve itself. A log the agent cannot edit records who proposed the action, who decided, and what ran.

The team writes the triggers: retry limits, missing context, thresholds, and policy boundaries. The model's confidence is not enough on its own. Partnership on AI says monitors should triage, and a person should judge the cases they cannot. NIST's tenets of 27 October 2026 are proposed, not a finished standard. They call for risk thresholds, design that accounts for consent fatigue, policy kept separate from the model — "Guardrails alone are insufficient" — deterministic access decisions, append-only logs, and a distinct agent identity linked to the person or organization that started the task. Authority narrows for a sub-agent. The agent does not use the user's password. NIST's August 2026 post says shared credentials make it unclear who acted.

## How oversight fails when it is only a button

Article 14 names automation bias: people tend to rely, or over-rely, on automated output. Partnership on AI, in a 2025 report, pairs that with algorithm aversion, rejecting a recommendation without justification. Attention, the report says, does not scale with longer workflows, and evidence is still thin on how much sign-off reduces real failures.

Rubber-stamping follows when every step asks. NIST's August 2026 post compares habitual allow-clicks to multi-factor-authentication fatigue: people approve to keep moving, and the prompt stops creating accountability. The October tenets say the design has to account for that consent fatigue. Anthropic, in April 2026, writes that users sometimes tune repeated prompts out.

Partnership on AI, drawing on healthcare and vehicle automation, describes alert fatigue, rushed reviews, and a risk of skill fade. Mitchell, Ghosh, and Passi (2026) caution, in a position paper rather than a measurement, that presence alone is not effective oversight.

A signature fails when it does not record what was approved. Agents also leave the assigned task. In Anthropic's October 2024 computer-use demo, the model stopped a screen recording and wandered into unrelated photos. That was an ordinary miss. Anthropic has also described hidden instructions in content the agent reads. A confirmation dialog does not fix a policy the model can bypass.

## Move one workflow, and keep the human on purpose

Move one copilot workflow the team already understands. List the side effects: what an agent would send, pay, delete, refund, purchase, or change in production. Let reversible, in-policy steps proceed. Pause only where being wrong is costly.

Start narrow. Show a plan the person can read. Add an action gate only where a mistake is expensive, and widen only after logs and reviews show the boundary holds. Show the reviewer the real action and its arguments, and give them a real reject. Record who decided. Keep a stop that puts the system into a safe state.

The end state is not an empty chair. The system does the routine work, and human judgment stays on the decisions that change the outcome.
