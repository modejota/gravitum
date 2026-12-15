# BinPar technical test

This repository is my solution to the technical test for the Analyst / Fullstack Developer position at BinPar: a web
application that teaches Newton's law of universal gravitation, with a language model as part of the learning
experience, and a gallery of periodic solutions to the three-body problem.

[![A 45-second tour of the app: the law, a prediction lab, the AI tutor, the three-body orbits and their stability, the orbit explorer and the bibliography](docs/media/showcase.jpg)](docs/media/showcase.mp4)

## Development

```sh
pnpm install
pnpm dev
```

The web app runs at http://localhost:3000 and the API at http://localhost:8787.

The agent guides rely on symlinks (`CLAUDE.md` → `AGENTS.md`, `.claude/skills` → `.agents/skills`). On Windows, enable
Developer Mode and clone with `git clone -c core.symlinks=true`.

## Languages

The app is available in English and Spanish and picks the browser's language, falling back to English; the gear in the
header changes it. Strings live in `apps/web/messages/{en,es}/<namespace>.json`.

- **Add a string:** add the same key to both files of its namespace and read it with `useTranslations('<namespace>')` (or
  `getTranslations` in async server code). A missing or misspelled key is a type error, and a unit test checks that both
  languages define the same keys.
- **Add a namespace:** create `en/<name>.json` and `es/<name>.json` and add one entry to `CATALOG` in
  `apps/web/src/i18n/messages.ts`.
- **Add a language:** add it to `LOCALES` in `packages/contracts/src/locale.ts`, add its folder under `messages/` and
  a loader per namespace in `CATALOG`, and give the tutor prompt its language lines in `packages/ai/src/prompt.ts`.

See [ADR 0019](docs/adr/0019-internacionalizacion.md).

## Production

```sh
docker compose up --build
```

The app is served at http://localhost:3000 through a Caddy reverse proxy, which sets `X-Forwarded-For` from the real
connection. The API and Redis, which keeps the tutor's usage limits, are only reachable inside the Compose network; the
web app forwards `/api` to the API. The tutor needs `AI_BASE_URL`, `AI_API_KEY` and `AI_MODEL` in `.env` to reach a
model from inside the containers.

## Showcase video

`docs/media/showcase.mp4` is recorded from the running app and edited with [HyperFrames](https://hyperframes.heygen.com).
Start the production build (`pnpm build`, then `pnpm --filter @gravitum/api start` and
`pnpm --filter @gravitum/web start`) and run:

```sh
pnpm showcase:record
pnpm showcase:render
```

`showcase:record` runs `apps/web/showcase/record.ts`, which drives Chromium through each shot and saves the clips to
`docs/media/showcase/assets` (gitignored). Pass shot names to record only those, such as `pnpm showcase:record lab nudge`.
`rolling-at.json` gives the second at which each shot's action starts, and the `data-media-start` of each clip in
`docs/media/showcase/index.html` trims from about there, so adjust them if a new recording drifts. The tutor's answer is
scripted, so the video does not depend on a model. `showcase:render` needs FFmpeg and renders at 25 fps, the rate
Playwright records at, so scrolling does not judder.

## Checks

```sh
pnpm check
```

Runs formatting, Oxlint, types, unit and property tests and React Doctor. `pnpm test:e2e` runs the Gherkin scenarios in `apps/web/e2e/features` (Playwright and axe). `pnpm eval` runs the tutor evals (`eval:scope` and `eval:classify`) against the model configured in `.env`.
