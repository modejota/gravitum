# 0000. Tech stack

- **Status:** Accepted
- **Type:** Architecture
- **Date:** 2026-12-15
- **Related:** [0001](0001-ai-tutor.md), [0003](0003-deployment.md), [0004](0004-physics-in-the-browser.md)

## Context

BinPar's brief asks for a web app that teaches Newton's law of universal gravitation to an adult with no physics
background, uses a language model as part of the learning, and shows a gallery of six periodic three-body orbits. The
reference deadline is one week. The brief fixes part of the stack on purpose, so that the interview can focus on what
was chosen inside it.

As an edtech product, we pictured a concrete learner inside that "adult": a young adult between the last years of
secondary school (bachillerato) and a first basic physics course, roughly 16 to 21 years old. The tone, the examples,
the depth of the chapters and the tutor's prompt aim at that reader, and still work for any adult with little or no
physics behind them.

A technical interview invites building the most future-proof, scalable and sophisticated system possible, just to show
what one can do. We chose the opposite: size every part to how the app will really be used, which is a few reviewers
who will spend a day on it at most, probably with the help of AI. In our view, building something far more complex
than its use requires is not good engineering, however impressive it looks. Each record says what we left out and when
it would earn its place, and [next steps](../next-steps.md) describes how the design would grow for a real product.

Tests are where we did not cut. Software that is not tested is not reliable, and it is not ready for production
whatever its size. The physics, the grading, the tutor's defenses and its usage limits are covered by unit and property
tests, the user flows by end-to-end scenarios with accessibility checks, and CI runs all of them.

### Constraints

- **Imposed:** TypeScript, Next.js, and npm or pnpm. A public GitHub repository with a README covering how to run it and
  the technical decisions. At least one of a deployed URL or a single Docker command that starts everything. Basic
  accessibility, mobile and desktop.
- **Chosen:** no database and no user accounts. A real edtech product would keep users and their learning progress on
  the server, but for a technical demo that is overkill. What we do need to keep, such as the tutor's conversations and
  the learner profile, lives in the browser, in `sessionStorage` and IndexedDB ([0001](0001-ai-tutor.md)). We accept
  losing it when the learner clears the browser or switches devices.
- **Chosen:** physics that is deterministic and tested, so the model never decides anything that can be computed.

## Decision

### pnpm monorepo without Turborepo

Two apps and six packages share one pnpm workspace:

| Workspace            | Role                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------- |
| `apps/web`           | Next.js 16 with the App Router and `cacheComponents`. UI, simulations, Web Workers.     |
| `apps/api`           | Hono 4 with `@hono/zod-openapi`. Tutor and classifier routes, usage limits, health.     |
| `packages/physics`   | Pure TypeScript: gravitation, the cannon, three bodies with Yoshida, the orbit catalog. |
| `packages/ai`        | Model client, prompts, tools, scope guard, classifier and evals. Node only.             |
| `packages/contracts` | Zod schemas shared by web and API.                                                      |
| `packages/env`       | Environment variables parsed with Zod; the only reader of `process.env`.                |
| `packages/ui`        | shadcn on Base UI with Animate UI primitives, theme tokens and the accessibility base.  |
| `packages/tsconfig`  | Shared TypeScript configs.                                                              |

A shared catalog in `pnpm-workspace.yaml` keeps one version of each dependency across packages. Packages import each
other only through their `exports`, and inside a package code uses `#/` subpath imports.

Turborepo is Vercel's task runner for JavaScript monorepos, and the usual companion of Next.js in templates such as
`create-turbo`. It works out the order of tasks from the dependency graph, runs independent ones in parallel, and caches
each task's output, locally or remotely, so an unchanged package is never built or tested twice. That pays off when
many packages each have their own build. Here the packages export their TypeScript source and have no build step: only
the two apps build. `pnpm -r` already runs scripts in dependency order, so Turborepo would add a config file and a
cache to maintain for a gain we could not measure. If the workspace grows to the point where CI time hurts, adding it
later touches the root scripts and little else.

### Pinned runtimes

`devEngines` pins Node 26.15.0 and pnpm downloads it when the system Node differs. `packageManager` pins pnpm 11.29.0.
Node 26 runs `.ts` files directly, so scripts such as `apps/api/scripts/test-redis.ts` need no build step.

### TypeScript 7 and React 19 with the compiler

TypeScript 7 is the compiler ported to native code. Microsoft measures type checks about ten times faster than
TypeScript 5, thanks to native execution and checking files in parallel, and the editor opens and answers sooner on
large projects. In this repository that shortens `pnpm check`, the pre-push hook and CI. The port no longer exposes the
classic JavaScript API, so Next checks types through the project's `tsc` with `experimental.useTypeScriptCli`.

React 19.3 runs with the React Compiler, which memoizes components and hooks at build time, so most re-render tuning
happens without hand-written `useMemo` or `useCallback`. It runs through its experimental Rust port for Turbopack.

### A separate Hono API behind a same-origin rewrite

The browser only calls `/api/*` on its own origin, and Next rewrites those requests to `API_URL`. There is no CORS, and
the setup is the same locally, in Docker and on Vercel.

Keeping the API apart puts the model client, the seal secret and Redis in a Node process the UI never ships, and lets
the API deploy as one streaming function ([0003](0003-deployment.md)). Putting backend logic inside the Next app
is convenient at first, but it ties the backend's deployment to Next's. At Aircury, deploying on AWS Lambda behind
CloudFront, that clashed with the setup the company already ran. A plain HTTP API deploys anywhere Node runs.

The API publishes its OpenAPI description at `/api/openapi.json` and an interactive reference at `/api/docs`, both
generated from the same Zod schemas that validate each request. The documentation cannot drift from the code, and a
frontend developer, another team or a client generator can learn and try the API without reading its source.

We stay on Hono 4.13 because Hono 5.0 came out on 2026-12-08 and `@scalar/hono-api-reference` still requires
`hono ^4.12.5`.

### Zod at every untrusted boundary

Requests, responses, URL params, model output and tool calls are parsed with Zod 4. Shared schemas live in
`@gravitum/contracts` and environment variables in `@gravitum/env`, so a wrong shape fails where it enters.

Citations follow the same idea: every source lives in one catalog, each page declares its list with
`defineSources([...] as const)`, and `<Cite>` only accepts ids from that list. A citation to a missing source is a type
error.

### Data fetching without a client cache

The app has almost no server data to fetch. Chapters, orbits and sources are static and render on the server per
language. The only calls go to the tutor: a streamed answer, a classification and a status check. The browser calls
them with `fetch` through one small module that parses every response with the shared contracts, and the tutor's state
lives in a session object that React reads with `useSyncExternalStore`.

TanStack Query shines at caching, deduplicating and refetching shared server state. A streamed answer that pauses for
the browser to run tools is none of that, and the cache would hold a copy of state the session already owns. If the
app gains real server data, such as progress or accounts, TanStack Query is the first thing we would add.

### Internationalization from the start

An app used across languages needs i18n, and adding it early costs little while retrofitting it later means touching
every string. The app ships in English and Spanish with `next-intl`: every route carries its locale (`/en/gravity`),
the first visit picks the browser's language, and pages stay static per language. Messages live in one JSON file per
namespace, typed from the English files, so a missing or misspelled key does not compile. The API returns error codes
and the web translates them, so the wording lives in one place. To add a language, add it to
`LOCALES` in `packages/contracts/src/locale.ts`, add its folder under `apps/web/messages/` and a loader per namespace
in `CATALOG` (`apps/web/src/i18n/messages.ts`), and give the tutor prompt its language lines in
`packages/ai/src/prompt.ts`.

### UI and styling

Tailwind CSS 4 with tokens in `@theme`, and components from `@gravitum/ui`: shadcn on Base UI, swapped to Animate UI
primitives where they exist. The look lives in the package's `globals.css`, not in each component.

### Tooling that enforces the rules

- Oxlint, type-aware, with the `oxlint-anti-slop` plugin and the React Doctor rules we enable through
  `oxlint-plugin-react-doctor`, and oxfmt for formatting.
- The React Doctor CLI (`pnpm doctor`) runs the full scan for React performance and bad practices, and fails on
  warnings.
- Lefthook runs format and lint on staged files before a commit, commitlint on the message, and types, tests and React
  Doctor before a push. Commit messages are a single Conventional Commits line.
- Vitest for unit and property tests. Playwright with `playwright-bdd` and axe for Gherkin user flows, on desktop and
  mobile.
- The Quality Gate workflow runs `pnpm check`, `pnpm build` and `pnpm test:e2e`. It starts by hand from the Actions
  tab, not on every push, because a full run takes several minutes, and again before every deployment
  ([0003](0003-deployment.md)).
- A ruleset on `main` requires a pull request and a `quality-gate` status on its latest commit, with the branch up to date. The Quality
  Gate posts that status as its last step, because GitHub does not count the checks of a workflow started by hand
  toward a pull request.
  Nothing merges without a green Quality Gate run on exactly what is merged, and a new push to the branch asks for a
  new run.

## Alternatives considered

| Option                     | Why not                                                                                                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| npm workspaces             | No catalog, and no runtime download through `devEngines`.                                                                        |
| Turborepo or Nx            | Caching and task graphs pay off with many packages that build; here only the two apps build and `pnpm -r` is enough.             |
| API as Next route handlers | Ties the backend to the frontend's framework and deployment, and mixes the model client, secrets and Redis into the web process. |
| TanStack Query             | Built for cached server state; the tutor's streamed, tool-driven turns already live in their own session object.                 |
| Hono 5                     | The OpenAPI reference package does not support it yet.                                                                           |
| ESLint and Prettier        | Oxlint and oxfmt cover type-aware rules and the anti-slop and React Doctor plugins, and run much faster.                         |

## Consequences

- **Gains:** one install, one version of each dependency, and lint rules that keep the code consistent whoever writes it.
  Contracts shared by web and API cannot drift apart without a type error, and neither can the API's documentation.
- **Costs we accept:** two deployables instead of one. Two experimental flags (`useTypeScriptCli` and the Rust React
  Compiler) that may break on a Next upgrade; if one breaks the build, we turn it off and update this record.
- **Revisit if:** `@scalar/hono-api-reference` supports Hono 5, the workspace grows enough that `pnpm -r` gets slow, or
  the app starts fetching shared server data.

## Verification

`pnpm check` runs formatting, Oxlint, types, unit tests and React Doctor. The Quality Gate runs it, along with the
build and the end-to-end suite, and the ruleset on `main` blocks a merge until it is green.
