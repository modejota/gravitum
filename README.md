# BinPar technical test

This repository is my solution to the technical test for the Analyst / Fullstack Developer position at BinPar: a web
application that teaches Newton's law of universal gravitation, with a language model as part of the learning
experience, and a gallery of periodic solutions to the three-body problem.

**Live app: <https://gravitum-web.vercel.app>.** No sign-up or setup needed; the AI tutor is connected.

https://github.com/user-attachments/assets/85bd8669-9f1a-494e-a7b4-2896bc8b3ffa

## What stands out

- **A tutor that operates the app.** It answers questions and, through typed tools, moves the labs, opens chapters and
  asks quiz questions. The answers to those questions are graded by code, never by the model.
- **Defenses that do not rely on the model.** A scope guard runs before every question, conversations are signed, and
  token budgets live in Redis ([0001](docs/adr/0001-ai-tutor.md)).
- **Physics in the browser.** A symplectic integrator draws the six orbits, and the orbit explorer searches for new
  ones in a Web Worker ([0004](docs/adr/0004-physics-in-the-browser.md)).
- **Predict, then check.** The labs can ask for a guess before showing the result, in an assessment mode that is off by
  default ([0006](docs/adr/0006-predict-before-check.md)).
- **An API apart from the UI,** with its OpenAPI reference at `/api/docs` ([0000](docs/adr/0000-tech-stack.md)).

## Development

Node 26 and pnpm 11, both declared in `package.json`.

```sh
pnpm install
pnpm dev
```

The web app runs at http://localhost:3000 and the API at http://localhost:8787. Without an AI key the tutor runs in a
no-AI mode: it says so, and the offline quizzes still work. To use a model, copy `.env.example` to `.env` and set
`AI_API_KEY` for Anthropic, or `AI_BASE_URL` for a local Anthropic-compatible server.

## Production

```sh
cp .env.example .env   # then set TUTOR_SEAL_SECRET and, for the tutor, AI_API_KEY
docker compose up --build
```

`TUTOR_SEAL_SECRET` is at least 32 random characters, and [ADR 0003](docs/adr/0003-deployment.md) has a command to
generate it. The app is served at http://localhost:3000 through a Caddy reverse proxy, which sets `X-Forwarded-For`
from the real connection. The API and Redis, which keeps the tutor's usage limits, are only reachable inside the
Compose network; the web app forwards `/api` to the API.

## Deployment

`.github/workflows/deploy.yml` deploys `main` to Vercel production when someone runs it by hand from the Actions tab.
It runs the Quality Gate first and deploys only if it passes; pushes and pull requests never deploy. The API and the
web app are two Vercel projects; the API is bundled into a single function by
`pnpm --filter @gravitum/api build:vercel`.

Redis runs on Upstash's free plan. [ADR 0003](docs/adr/0003-deployment.md#deploying-from-scratch) walks through the
whole setup from scratch: Upstash, both Vercel projects and their variables, and the GitHub secrets the workflow needs.

## Checks

```sh
pnpm check
```

`pnpm check` runs formatting, Oxlint, types, unit and property tests and React Doctor. `pnpm test:e2e` runs the Gherkin
scenarios in `apps/web/e2e/features` (Playwright and axe, on desktop and mobile). `pnpm eval` runs the tutor evals
(`eval:scope` and `eval:classify`) against the model configured in `.env`.

The Quality Gate runs all of this in CI. It starts by hand from the Actions tab, and a pull request can only merge into
`main` once it has passed on the branch's latest commit.

## Decisions and limits

The technical decisions, with their trade-offs, are in [`docs/adr`](docs/adr/README.md). Start with
[0000](docs/adr/0000-tech-stack.md) for the stack and [0001](docs/adr/0001-ai-tutor.md) for the tutor.

Known limits:

- There is no database or accounts, so progress and conversations live in the browser. [Next steps](docs/next-steps.md)
  covers what a real product would add.
- The Content Security Policy allows `'unsafe-inline'` scripts, because nonces would make every page render per request
  ([0002](docs/adr/0002-web-security-headers.md)).
- The explorer avoids close encounters between bodies, so it cannot find orbits that need them
  ([0004](docs/adr/0004-physics-in-the-browser.md)).
- If the scope guard fails, the tutor refuses the question, which can reject a legitimate one. Concept questions are
  graded by the model and no eval covers them yet ([0001](docs/adr/0001-ai-tutor.md)).
- Prediction questions are fixed per lab ([0006](docs/adr/0006-predict-before-check.md)).

## How I used AI

Several AI tools were used to build this product.

- **Ideas and plan.** For brainstorming and for gathering and refining ideas, I used Matt Pocock's Grilling skill. Once
  the idea was settled and a plan existed, I had an orchestrator agent, usually a stronger model (Opus), direct
  cheaper agents (Sonnet) to implement it. They followed the rules and suggestions of other skills, and my own coding
  standards: readable code, good performance, smooth animations, and a pleasant look.
- **Design.** I refined the initial design in Claude Design, starting from the Impeccable skill. I first hesitated
  between a galaxy theme and something closer to a museum or classic book, and I chose the second.
- **Editor.** I used Claude's integration in the Zed IDE.
- **Performance, security and review.** I found Google's latest model, Gemini 4, stronger for performance and security work,
  so I used it through the Antigravity CLI for those tasks. In the final phases it also reviewed the code written by
  Opus and Sonnet.

How AI works inside the product is covered in [ADR 0001](docs/adr/0001-ai-tutor.md).

The agent guides rely on symlinks (`CLAUDE.md` → `AGENTS.md`, `.claude/skills` → `.agents/skills`). On Windows, enable
Developer Mode and clone with `git clone -c core.symlinks=true`.
