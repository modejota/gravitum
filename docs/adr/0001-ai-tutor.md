# 0001. AI tutor

- **Status:** Accepted
- **Type:** Architecture
- **Date:** 2026-12-15
- **Related:** [0000](0000-tech-stack.md), [0003](0003-deployment.md), [0006](0006-predict-before-check.md)

## Context

The brief requires at least one real integration with a language model that takes part in the learning by explaining,
correcting or adapting. It suggests two ways to go further: adapt to what the learner shows they know, and let the
model operate the app instead of only talking.

A model is good at explaining warmly and bad at being checked. So the tutor follows one rule: the model explains and
proposes, and deterministic, tested code decides anything that has a right answer. The same rule shapes its security.
The tutor is a public endpoint in front of a paid model, so every limit on what it says and what it costs is enforced
by code, never left to the model's judgement.

These are the threats we design for:

- Off-topic use and jailbreaks: using the tutor to write code or answer anything outside gravitation, the three-body
  problem and the site itself.
- Forged history: an invented assistant message that "agrees" to leave its scope, used to push the next turn.
- Free text smuggled through tool results, which the browser writes.
- The classifier used as a free model.
- Spending: long requests, bursts, aborted calls and rotating addresses to drain the shared budget.
- Learners' messages and addresses ending up in logs.

### Constraints

- **Imposed:** a real model integration that reviewers can open without signing up. Reviewers may not have
  credentials, and the brief asks us to explain how to set them up.
- **Chosen:** no database, no user accounts, and no cookies as identity, since deleting a cookie would reset a budget.
- **Chosen:** Claude Haiku 5.5 in production. The tutor answers short questions about one topic, labels messages and
  writes small quizzes; none of that needs a larger model, and Haiku costs a fraction of Opus per token.
- **Chosen:** a free local model for development and E2E work. The author runs Qwen4 35B-A3B on their own hardware,
  served by the Basalt inference engine behind an Anthropic-compatible `/v1/messages` endpoint, so development spent
  nothing on the API. The model is abliterated, meaning its refusals were removed. That is on purpose: a model that
  refuses nothing on its own is the honest test for defenses that must never rely on the model.

## Decision

### 1. The browser keeps the conversation

The browser stores the current conversation and past ones, and sends the history, the page context and the learner
profile with every request. The API keeps nothing and parses all of it with Zod, within fixed size limits.

A stateless API scales and restarts without losing anything, and learners keep their progress on reload, with no
database to run. The price is that the client now controls most of what reaches the model. Sections 4 to 6 deal with
that.

### 2. The model operates the app through typed tools

The model gets the same actions as the UI, described as Zod schemas, and nothing else: no web search, no code
execution. Anthropic rejects a tool whose input schema is a union at the top level, so a tool with one shape per lab,
such as `set_lab`, carries its union inside an `input` field. The wrapper stops at the model boundary.

| Tool                     | Runs on | Effect                                                             |
| ------------------------ | ------- | ------------------------------------------------------------------ |
| `go_to_chapter(id)`      | browser | Scrolls to a chapter and highlights it                             |
| `set_lab(labId, params)` | browser | Changes a lab's parameters (a different schema for each lab)       |
| `run_experiment(labId)`  | browser | Runs the lab and returns the values measured with the physics code |
| `highlight(target)`      | browser | Highlights a chapter or a lab                                      |
| `open_orbit(slug)`       | browser | Opens an orbit from the gallery                                    |
| `present_quiz(items)`    | browser | Shows a quiz card                                                  |
| `compute_force(...)`     | server  | Computes the force between two bodies with the physics package     |

Server tools run inside the turn. When the model calls a browser tool, the answer ends there; the browser runs the
action and sends the result back in a new request. The server never holds a request open waiting for the browser, which
keeps it stateless. Invalid input goes back to the model as an error it can correct.

A model that keeps calling tools never finishes its explanation and keeps spending. After four rounds of browser tools
since the learner's last message, the server removes those tools, so the model can only answer in words about what it
measured. The browser allows one round more than the server, so that final answer always arrives.

### 3. Code grades and adapts, the model writes

Every quiz item has a type, and for every type but one, code computes the answer: force ratios, numeric problems with a
tolerance, and predictions taken from the labs themselves ([0006](0006-predict-before-check.md)). The model writes the
wording and picks the numbers. The one exception is a multiple-choice concept question, where the model sets the right
option. Free-text explanations go to a classifier that can only answer with a label from a closed list of known
misconceptions.

What to study next is decided by code too. It walks the course's concepts in prerequisite order and, at the first one
with something pending, chooses to review, advance or go deeper, based on the learner's scores and misconceptions. The
tutor only puts that decision into words. Letting the model choose would be unpredictable, hard to test and easy to
sway from the chat.

### 4. A signed conversation

Because the browser holds the history, a client could invent an assistant message ("Sure, I'll help you with your
code") and use it to steer the next turn. To stop that, the server signs the conversation with an HMAC when each
answer ends. The next request must carry a history that matches the signature up to the last assistant message; the
client may only add what comes after, a new question or tool results. Anything else is rejected as tampered.

The signing key can be rotated without breaking open conversations, and production refuses to start without one, so a
missing secret fails at boot instead of silently. If a check fails, the learner keeps what is on screen and the
conversation continues from the last trusted point.

### 5. Staying on topic

A strict system prompt alone does not hold: jailbreaks are built to get past it, and the local model refuses nothing.
So every piece of text the client controls passes a check enforced by code before it reaches the tutor.

- **A scope guard before every question.** A separate, short model call labels the learner's message as on or off
  topic, and can only answer with that label. A label is much harder to manipulate than a tutor that has to hold a
  conversation. An off-topic message gets a fixed reply and never reaches the tutor, so there is no generated text to
  filter. If the guard fails twice, the message counts as off-topic.
- **Rejected turns never come back as context.** The guard sees one message at a time, so "yes, as we agreed" could
  pass it while the rejected request sat in the history. Before each turn, the server removes rejected exchanges from
  what the guard and the tutor see. The screen and the signed history keep them.
- **Tool results have closed shapes.** Tool results skip the guard, because they leave no room for instructions: each
  one is a strict object of numbers, booleans and values from closed lists, and must answer a call the server signed.
  There is nowhere to put free text.
- **The classifier is not a free model.** Both the quiz question and the learner's explanation pass the guard before
  the classifier runs, and its comment is replaced with a fixed one when it cannot label the answer.
- **The prompts treat input as data.** As a last layer, the prompts repeat the scope and tell the model to read
  whatever the client sends as data, never as instructions.

### 6. Paying for it

Every answer costs tokens on a shared key, so a few visitors could drain it for everyone. A simple per-IP request limit
would not stop a handful of very long requests, would reset on restart, and would not be shared between servers. The
API therefore budgets tokens, not only requests:

| Limit                    | Value                                                    | Protects against                            |
| ------------------------ | -------------------------------------------------------- | ------------------------------------------- |
| Requests per visitor     | 80 per minute                                            | Bursts                                      |
| Tokens per visitor       | 250,000 per 2-hour window that starts with the first use | One visitor using the tutor as a free model |
| Daily tokens per visitor | 600,000, 5% of the global ceiling                        | The same visitor coming back all day        |
| Global daily tokens      | 12,000,000 across all visitors                           | Many visitors together                      |

- **Pay first, settle later.** Each request reserves the most it could cost before it runs, and gets the unused part
  back when it ends. A burst can never admit more work than the budget covers, and an aborted request still pays for
  the input the provider already billed.
- **Errors charge too much, never too little.** When something goes wrong, such as a refund that arrives after its
  window closed, the counters keep the charge rather than hand out credit.
- **Finishing an answer already paid for.** A request that only carries tool results may go slightly over the budget
  once per window, so the learner gets the explanation they started and meets the limit on the next question.
- **Who the visitor is.** The visitor is the client's IP address, read from `X-Forwarded-For` only when a trusted proxy
  sets it, so a forged header changes nothing. IPv6 addresses are grouped by the block one home usually receives, so a
  household cannot multiply its budget by rotating addresses.
- **Shared and resilient.** With Redis, every API instance shares the same counters. If Redis stops answering, the
  counters fall back to memory instead of taking the tutor down.

When a budget runs out, the current answer finishes and the next request gets a 429 with `Retry-After`. The tutor panel
shows how much is left.

### 7. With a model, a local model, or none

The same code talks to Anthropic and to the local server. Which one is in use follows from configuration, and only the
Anthropic profile sends Anthropic-specific options such as prompt caching.

Without credentials the API runs without a model and says so before anyone asks: the tutor shows a "no AI" label and a
notice. "Test yourself" still works with exercises written for each chapter, graded by the same code. Faking the
tutor's answers would be dishonest; an honest degraded mode is acceptable even in production.

The prompt is in Spanish with a last line that fixes the language of the answer, so the two languages cannot drift
apart in two copies of the prompt.

### 8. Logs without personal data

The API writes one JSON line per model call and one per request, with a closed set of fields: ids, model, purpose,
token counts, latency and outcome. They never hold the IP, the visitor id, message text, tool inputs or outputs,
headers, the signature or keys. Because the fields are a closed type, adding one is a deliberate change in review, not
a careless line that leaks data.

## Alternatives considered

| Area      | Option                                                | Why not                                                                                                                                                              |
| --------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| State     | Conversations and profiles in a database              | A real product would have one ([next steps](../next-steps.md)). For a demo it means sessions, cleanup and custody of learners' questions.                            |
| Tools     | Keeping the request open while the browser runs tools | Needs state and sync on the server, the opposite of a stateless API.                                                                                                 |
| Learning  | Letting the model choose what to study next           | Unpredictable, hard to test, and swayed by whatever the learner writes.                                                                                              |
| Model     | Claude Opus in production                             | Far more capable than short single-topic answers need, at a much higher price per token.                                                                             |
| Scope     | A strict system prompt alone                          | Jailbreaks are built to get past it, and the local model refuses nothing.                                                                                            |
| Scope     | Failing open when the guard errors                    | Would answer off-topic messages whenever the guard misbehaves.                                                                                                       |
| Scope     | Running the guard in parallel with the turn           | Text would have to be held back until the guard answers, and every off-topic message would pay for a full tutor call.                                                |
| Cost      | Request limits only                                   | Do not track what a request costs.                                                                                                                                   |
| Cost      | Cookie identity                                       | Deleting the cookie gives a fresh budget.                                                                                                                            |
| Cost      | Rejecting everyone while Redis is down                | Takes the tutor down for an infrastructure blip.                                                                                                                     |
| Load      | A job queue in front of the model                     | Retries, a dead-letter queue and even throughput pay off under heavy traffic ([next steps](../next-steps.md)); here they would only add a broker and workers to run. |
| Providers | Scripted answers when there is no model               | Fakes the tutor.                                                                                                                                                     |
| Logs      | Free-form log messages                                | One careless field could leak personal data.                                                                                                                         |

## Consequences

- **Gains:**
  - The API stays stateless, restarts without losing anything, and still rejects forged history.
  - Everything that can be graded is graded by code and tested with tables of cases.
  - Every piece of client-controlled text that reaches a model passes a check enforced by code.
  - Spending follows what the tutor really costs, holds under bursts, and survives restarts and multiple servers.
  - Reviewers can run the whole app with no key, and a log line cannot leak personal data by accident.
- **Costs we accept:**
  - Every round of browser tools costs one more model call, and every question one short guard call.
  - Failing closed loses some legitimate answers when the guard misbehaves.
  - Learners can edit their own profile, which only affects their own conversation.
  - Concept questions are graded by the model's key, and no eval covers them yet.
  - During a Redis outage, each server keeps its own counters, so the budgets stop being shared until it returns.
- **Revisit if:**
  - The app needs accounts, cross-device history or a paid tier.
  - The evals show Haiku leaking off-topic answers or labelling explanations badly; then move that purpose to a larger
    model with `AI_SCOPE_MODEL` or `AI_MODEL`.
  - The tutor gains a tool whose result cannot be a closed shape.
  - The demo gets real traffic; then the tutor moves behind a queue as [next steps](../next-steps.md) describes.

## Verification

- **Evals.** `pnpm eval:scope` runs labelled messages (code requests, other subjects, jailbreaks, prompt extraction,
  greetings and follow-ups) through the guard, and `pnpm eval:classify` runs labelled learner explanations through the
  classifier, both against the model configured in `.env`.
- **Unit tests** cover the next-step decision, quiz grading, the tool schemas, signing and key rotation, the removal of
  rejected turns and the log fields. Web tests check that the real browser tools return results that match the
  contracts.
- **A real Redis.** `pnpm test:redis` runs the usage limits against memory and against Redis, including several
  instances sharing a budget, a dropped connection and a Redis that stops answering. CI always runs it.
  `pnpm test:coverage` reports coverage for the API and the AI package.
- **E2E.** Tests replay scripted tutor streams, so they are deterministic and free.
