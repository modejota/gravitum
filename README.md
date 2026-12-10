# BinPar technical test

This repository is my solution to the technical test for the Analyst / Fullstack Developer position at BinPar: a web
application that teaches Newton's law of universal gravitation, with a language model as part of the learning
experience, and a gallery of periodic solutions to the three-body problem.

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

The app is served at http://localhost:3000.
