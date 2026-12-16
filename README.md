# BinPar technical test

This repository is my solution to the technical test for the Analyst / Fullstack Developer position at BinPar: a web
application that teaches Newton's law of universal gravitation, with a language model as part of the learning
experience, and a gallery of periodic solutions to the three-body problem.

**Live app: <https://gravitum-web.vercel.app>.** No sign-up or setup needed; the AI tutor is connected.

https://github.com/user-attachments/assets/85bd8669-9f1a-494e-a7b4-2896bc8b3ffa

## Development

```sh
pnpm install
pnpm dev
```

The web app runs at http://localhost:3000 and the API at http://localhost:8787.

The agent guides rely on symlinks (`CLAUDE.md` → `AGENTS.md`, `.claude/skills` → `.agents/skills`). On Windows, enable
Developer Mode and clone with `git clone -c core.symlinks=true`.

## Production

```sh
docker compose up --build
```

The app is served at http://localhost:3000 through a Caddy reverse proxy, which sets `X-Forwarded-For` from the real
connection. The API and Redis, which keeps the tutor's usage limits, are only reachable inside the Compose network; the
web app forwards `/api` to the API. The tutor needs `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL` in `.env` to reach a
model from inside the containers.

## Deployment

`.github/workflows/deploy.yml` deploys `main` to Vercel production when someone runs it by hand from the Actions tab.
It runs the Quality Gate first and deploys only if it passes; pushes and pull requests never deploy. The API and the web app are two Vercel projects; the API is bundled
into a single function by `pnpm --filter @gravitum/api build:vercel`.

Redis runs on Upstash's free plan. [ADR 0003](docs/adr/0003-deployment.md#deploying-from-scratch) walks through the
whole setup from scratch: Upstash, both Vercel projects and their variables, and the GitHub secrets the workflow needs.

## Checks

```sh
pnpm check
```

Untested software is not reliable, so the project carries tests at every level, and the Quality Gate runs them on every push.
`pnpm check` runs formatting, Oxlint, types, unit and property tests and React Doctor. `pnpm test:e2e` runs the Gherkin scenarios in `apps/web/e2e/features` (Playwright and axe). `pnpm eval` runs the tutor evals (`eval:scope` and `eval:classify`) against the model configured in `.env`.

## Decisions and limits

The technical decisions, with their trade-offs, are in [`docs/adr`](docs/adr/README.md). Start with
[0000](docs/adr/0000-tech-stack.md) for the stack and [0001](docs/adr/0001-ai-tutor.md) for the
tutor. [Next steps](docs/next-steps.md) covers what a real product would add, such as a database and accounts.
