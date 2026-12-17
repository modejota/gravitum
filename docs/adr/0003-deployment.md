# 0003. Deployment

- **Status:** Accepted
- **Type:** Architecture
- **Date:** 2026-12-15
- **Related:** [0000](0000-tech-stack.md), [0001](0001-ai-tutor.md)

## Context

Reviewers must be able to see the app without setting up the environment by hand. The app has two deployables, the
Next.js web and the Hono API ([0000](0000-tech-stack.md)), plus Redis for the usage limits
([0001](0001-ai-tutor.md)).

The API imports with `#/` and `.ts` extensions. Vercel's Node function builder does not follow those imports, so the
function ships without `src/`, and without a framework it publishes the code in `apps/api` as static files.

### Constraints

- **Imposed:** at least one of a deployed URL in the README, which the brief strongly recommends, or a single Docker
  command that starts everything. Instructions for any credentials.
- **Chosen:** both. Vercel's free Hobby plan for the online version.

## Decision

### Docker Compose

`docker compose up --build` starts four services: `redis`, `api`, `web` and `edge`, a Caddy reverse proxy. The app is
served at `http://localhost:3000` through Caddy, which sets `X-Forwarded-For` from the real connection; Next's rewrite
forwards the header but does not add the client address. The API and Redis publish no ports and are only reachable
inside the Compose network. Compose requires `TUTOR_SEAL_SECRET` in `.env` ([0001](0001-ai-tutor.md)).

### Vercel, built in CI

- Two Vercel projects, one per app. The web rewrites `/api` to `API_URL`, which on Vercel is the API project's
  production URL.
- Deploying is a deliberate act. `.github/workflows/deploy.yml` only runs when someone starts it by hand from the
  Actions tab, and only from `main`. Pushes and pull requests never deploy, so nothing reaches the reviewers' URL by
  accident in the middle of a change. The workflow first runs the whole Quality Gate on that commit, and deploys only if
  it passes.
- There is only production. Without automatic deployments there are no pull request previews either, which also
  removes their trap: a preview web would have talked to the production API, because `API_URL` is fixed when the web
  is built. A pull request is checked by running the Quality Gate on its branch, end to end included, and it cannot merge until that run passes.
- The API deploys first and the web second, so a new web never talks to an older API.
- CI builds and Vercel only receives the output (`vercel deploy --prebuilt`). Vercel runs no install or build, and the
  Git integrations are off.
- `scripts/build-vercel.ts` bundles the API with Rolldown into one file and writes it in the Build Output API format: a
  Node 26 function with streaming and a 300-second maximum duration, the Hobby plan's cap and above the length of a
  tutor turn. The function's own config sets `NODE_ENV=production`, so the production checks hold without relying on the
  project settings: a seal secret and Redis are required, and
  unlimited mode is refused. Every route goes to that function. `src/vercel.ts` uses `getRequestListener` from
  `@hono/node-server`, which keeps `c.env.incoming` so `proxy-addr` identifies the visitor as it does on our own
  server.
- Redis is Upstash's free plan: one database, 500K commands and 256 MB a month, far more than a few reviewers use. It
  speaks the Redis protocol over TLS, so the API's `ioredis` client connects with a `rediss://` URL and no code
  changes. The database lives in AWS us-east-1, next to Vercel's default function region (`iad1`), so the limits add
  little latency to each request.

## Alternatives considered

| Option                                  | Why not                                                                                                                |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Vercel's Git integration builds the API | Does not follow `#/` imports with `.ts` and publishes the source as static files.                                      |
| Only Docker, or only Vercel             | Either meets the brief. With both, reviewers can open a URL or run everything locally with their own model.            |
| Deploying the web before the API        | A new web could call routes an older API does not have.                                                                |
| Deploying on every push to `main`       | Any merge would change what reviewers see without anyone deciding it.                                                  |
| Preview deployments for pull requests   | A preview web would talk to the production API, and the Quality Gate already tests each pull request before it merges. |

## Consequences

- **Gains:** bundling removes any dependence on how Vercel resolves modules, and only the function ships. Building in
  CI reuses the declared Node and pnpm versions and leaves the Quality Gate as the only gate.
- **Costs we accept:** two Vercel projects and their variables to keep in sync. Streaming through the Compose proxy has
  not been measured; the API sends `Cache-Control: no-cache, no-transform` so Next's rewrite does not buffer the SSE.
- **Revisit if:** a tutor turn could take longer than 300 seconds, or Vercel's builder learns to follow subpath imports.

## Verification

After changes to Dockerfiles, `next.config.ts` or environment handling, run `docker compose up --build` and check the app
and `/api/health`. The deploy workflow runs the Quality Gate as its first job and stops if it fails.

## Deploying from scratch

The steps below take a new person from nothing to a deployed app. Do them once, in this order.

### 1. Accounts and secrets

You need admin access to the GitHub repository and free accounts on [Vercel](https://vercel.com) (Hobby plan) and
[Upstash](https://upstash.com). For a tutor that answers, you also need an [Anthropic API key](https://console.anthropic.com);
without one the app deploys and runs with the tutor in its no-AI mode.

Generate the secret that signs tutor conversations, and keep it somewhere safe:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

### 2. Redis on Upstash

1. In the Upstash console, create a Redis database. Pick AWS and the region **us-east-1 (N. Virginia)**.
2. Open the database and copy its connection URL for TCP clients. It looks like
   `rediss://default:<password>@<name>.upstash.io:6379`. It must start with `rediss://`; Upstash always uses TLS.

### 3. Two Vercel projects

Create both projects from the Vercel dashboard (**Add New → Project**), without importing a Git repository, or from a
terminal with the Vercel CLI (`npx vercel project add <name>`). Call them, for example, `gravitum-api` and
`gravitum-web`.

**API project** (Settings):

- Build and Deployment: Framework Preset **Other**, Node.js Version **26.x**. CI builds the API, so nothing else is
  needed here.
- Environment Variables, for Production:

  | Variable            | Value                                                   |
  | ------------------- | ------------------------------------------------------- |
  | `TUTOR_SEAL_SECRET` | The secret from step 1                                  |
  | `REDIS_URL`         | The Upstash URL from step 2                             |
  | `AI_API_KEY`        | The Anthropic API key (leave it out for the no-AI mode) |
  | `AI_MODEL`          | Optional. Defaults to `claude-haiku-5-5`                |

**Web project** (Settings):

- Build and Deployment: Framework Preset **Next.js**, Root Directory **`apps/web`**, Node.js Version **26.x**. Keep
  "Include files outside the root directory" enabled, because the web imports the workspace packages.
- Environment Variables, for Production: `API_URL` set to the API project's production domain, which is normally
  `https://<api project name>.vercel.app`, such as `https://gravitum-api.vercel.app`. After the first deploy, confirm
  it on the API project's overview; if Vercel gave it a different domain, fix `API_URL` and deploy again. Use the
  domain, not a deployment URL such as `gravitum-api-abc123.vercel.app`: deployment URLs sit behind Vercel's Deployment
  Protection, and the web's rewrite would get a login page instead of the API.

### 4. Connect GitHub Actions to Vercel

1. In Vercel, **Account Settings → Tokens**, create a token with access to the team that owns both projects.
2. Find the IDs: the team ID in the team's **Settings → General**, and each project's ID in the project's **Settings →
   General**.
3. In GitHub, **Settings → Secrets and variables → Actions**, add:

   | Kind     | Name                    | Value                |
   | -------- | ----------------------- | -------------------- |
   | Secret   | `VERCEL_TOKEN`          | The token            |
   | Variable | `VERCEL_ORG_ID`         | The team ID          |
   | Variable | `VERCEL_API_PROJECT_ID` | The API project's ID |
   | Variable | `VERCEL_WEB_PROJECT_ID` | The web project's ID |

The workflow creates the GitHub environments `production-api` and `production-web` the first time it runs.

### 5. Leave Git deployments off

Vercel must not build on its own; CI builds and uploads the result. `apps/web/vercel.json` already turns off Git
deployments for the web. Do not connect the API project to the repository.

### 6. Deploy

Merge what you want to publish into `main`. Then, in GitHub, open **Actions → Deploy → Run workflow**, keep `main` as
the branch, and run it. The workflow runs the Quality Gate on that commit, and when it passes, deploys the API and then
the web to production. Each job writes its URL in the run's summary. Nothing deploys until someone runs it.

### 7. Check it

1. Open the web's production URL and switch languages from the header.
2. Open `<web URL>/api/health`. It should answer `{"status":"ok", ...}` through the web's rewrite.
3. Open the tutor. With a key, it answers a question about gravity and the usage meter moves; without one, it shows the
   no-AI notice.

If the API fails to start, its logs in Vercel (**Project → Logs**) name the missing or invalid variable: the API
refuses to start in production without `TUTOR_SEAL_SECRET` or `REDIS_URL`, or with an invalid `TRUST_PROXY`.

### Rolling back

In the Vercel project, **Deployments**, open an earlier production deployment and choose **Instant Rollback**. Roll back
the web and the API together if a change touched both.
