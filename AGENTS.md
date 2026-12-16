# BinPar technical test

Next.js app that teaches Newton's law of universal gravitation and shows a gallery of periodic three-body orbits, backed by a Hono API. Requirements are in `Prueba técnica · BinPar.pdf`; decisions are in `docs/adr/` and known limits in the README.

Before implementing or refactoring, read and follow [coding-standards](.agents/skills/coding-standards/SKILL.md). It is the required design standard for all generated code. Read the nearest app/package `AGENTS.md` for local constraints; shared workflow and checks live here.

## Design and organization

- Share repeated behavior at the narrowest useful scope: within the feature/package first, then a `packages/*` workspace package only when both apps need it. React helpers stay in `apps/web`; domain logic stays with its domain.
- Write self-explanatory code with no comments. Record the reasons behind deliberate choices as described in coding-standards, as English ADRs in `docs/adr/` that follow `docs/adr/template.md`, named `NNNN-kebab-case-title.md`. When the code changes a decision, rewrite its ADR; add a new one only for a new area. User-facing prose should be natural, direct, and concise.

## Project conventions

- Use pnpm and the declared runtime versions (`devEngines` in the root `package.json`). Use workspace dependencies and the shared catalog in `pnpm-workspace.yaml`; declare dependencies in their consuming package.
- Inside a package, import with `#/` subpath imports (`#/app.ts`, `#/orbits/catalog.ts`); relative imports are a lint error. Across packages, import only what a package exposes in its `exports`.
- Apps compose packages through public exports. Keep Node-only code (filesystem, `process`) out of client components and Web Workers.
- UI components live in `@gravitum/ui`: shadcn on Base UI, with Animate UI primitives where they exist. Add components with `pnpm --filter @gravitum/ui exec shadcn add <name>`, then swap the primitive import to `@animate-ui/react/primitives/base-ui/<name>` when Animate UI offers it; a component that uses an Animate UI primitive must start with `'use client'`, because a Server Component cannot read members of a client module's namespace. The CLI does not always install the primitive's dependencies; add any missing ones to the catalog. Inside this package, imports follow the shadcn shape without extensions (`#/components/button`, `#/lib/utils`). Theme tokens, Tailwind sources, and the accessibility baseline live in its `globals.css`; style the look there, not per component.
- Use Zod at untrusted boundaries: requests, responses, URL params, LLM output, and tool calls. Shared schemas live in `@gravitum/contracts`. Reuse the original owner-defined type wherever its semantics fit; derive variations with `Pick`, `Omit`, or other type utilities instead of redeclaring fields.
- Read environment variables only through `@gravitum/env`, never `process.env`. There is a single `.env` at the repository root; document every variable in `.env.example`.
- Oxlint, including `anti-slop` and React Doctor, is enforced policy. Consult `.oxlintrc.json` and the rule implementation when needed; fix the underlying design rather than evading a rule or weakening checks.
- Commit messages are a single Conventional Commits header with no body and no AI attribution; commitlint enforces it.
- Keep local guides only where they add package-specific knowledge. Avoid repeating this guide, lint rules, or facts cheaply discoverable from code and manifests.

## Tests

Unit tests use Vitest and sit next to the code as `*.test.ts`. User flows and accessibility are Gherkin scenarios in `apps/web/e2e/features/*.feature`, run on Playwright through `playwright-bdd`, with their steps in `apps/web/e2e/steps` and axe for accessibility, on desktop and mobile. Write each flow as a `.feature` narrative and reuse existing steps before adding new ones; a scenario tagged `@lang-<locale>` runs with that browser language. `pnpm test:e2e` generates the specs into `.features-gen` first.

`pnpm test:coverage` reports coverage for the API and the AI package; a change to the tutor, the usage limits or the API routes should keep it from dropping. The usage limits also have a suite against a real Redis (`*.redis.test.ts`, skipped without `TEST_REDIS_URL`): run it locally with `pnpm test:redis` (needs Docker), and CI always runs it. The usage limits also have a suite against a real Redis (`*.redis.test.ts`, skipped without `TEST_REDIS_URL`): run it locally with `pnpm test:redis` (needs Docker), and CI always runs it. Run affected tests with concise output. If a suite is expensive, run focused coverage and report what remains unverified; keep full logs out of the conversation.

## Before handoff

Run from the repository root:

1. Format with `pnpm format`; use the formatter rather than hand-formatting.
2. Run `pnpm check` for formatting, Oxlint/anti-slop, types, unit tests, and React Doctor. Fix actionable React Doctor findings, prioritizing performance and bugs; skipping a rule requires a concrete, documented reason, never just a better score.
3. When routes, pages, or the API change, run `pnpm build` and `pnpm test:e2e`.
4. When Dockerfiles, `next.config.ts`, or environment handling change, run `docker compose up --build` and check the app and `/api/health`.

For documentation-only changes, check formatting, links, paths, and documented commands. Report remaining failures and unverified behavior explicitly.
