# Next steps

The demo is sized for a few reviewers who will spend a day on it at most, probably with the help of AI
([ADR 0000](adr/0000-tech-stack.md)). It keeps everything
in the browser, has no accounts, and calls the model directly from each request. A real edtech product with many
learners would need more, and this is how we would add it without changing the shape of the monorepo.

## Persistence

- **A `packages/db` workspace package** with Drizzle ORM: the schema in TypeScript, migrations generated from it, and
  the client. Only the API depends on it; the web app keeps talking to the API over HTTP.
- **PostgreSQL in `docker-compose.yml`**, next to Redis, so `docker compose up --build` still starts everything with one
  command. In production, a managed PostgreSQL.
- **Repository classes in the same package**, one per aggregate (learners, progress, conversations). The API's services
  call the repositories and never write queries themselves, the same way the usage limits already sit behind a
  repository today. Tests can swap a repository for an in-memory one.
- **Zod at the edge stays.** Contracts in `@gravitum/contracts` keep describing what crosses HTTP; database rows map to
  them in the repositories.

## Authentication

- **A `packages/auth` workspace package** that wraps the provider, so the API depends on our own small interface and
  not on a vendor.
- **better-auth by default.** It is open source and self-hosted, stores its data in our own database through a Drizzle
  adapter, and covers email and password, social login, sessions and two-factor authentication without a paid service.
- **A managed provider when the company needs one.** If BinPar already runs a proprietary identity system, or the
  product lives on AWS and Amazon Cognito fits the rest of the platform, the same package wraps that instead and the
  API does not change.

Once both exist, conversations and the learner profile move to the server, so they survive a cleared browser or a new
device. The tutor's usage budgets attach to the account instead of the IP address, which ends the guesswork about
shared networks ([ADR 0001](adr/0001-ai-tutor.md)).

## Observability and performance testing

Today the API writes structured JSON logs with a closed set of fields and no personal data, and exposes
`/api/health`. That is enough to debug a demo from the terminal. A product in production needs to notice problems
before learners report them, so we would add:

- **Sentry for errors**, in the browser, the Next server and the API, with source maps uploaded on each deploy and
  every event tagged with its release. A `beforeSend` hook scrubs message text, IPs and headers, the same rule the logs
  already follow ([ADR 0001](adr/0001-ai-tutor.md)).
- **OpenTelemetry traces** from the browser request through the API to each model call, with the purpose, the model,
  the token counts and the latency as span attributes. One slow answer can then be traced to the guard, the tutor or
  the provider. Any OTLP backend works: Grafana Tempo, Honeycomb or Datadog.
- **Metrics and alerts** on the numbers that matter for this app: time to the first token, tokens spent per hour
  against the global ceiling, the rate of 429s, how often the scope guard rejects or fails, and how often the usage
  limits fall back to memory because Redis is down. The JSON logs ship to Loki, Datadog or CloudWatch, and dashboards
  and alerts sit on top.
- **Real-user Core Web Vitals** from the browser, through Vercel Speed Insights or the `web-vitals` library, since lab
  scores do not show what learners on cheap phones experience.

Before launch, and again before any expected peak such as the start of a course, we would test load:

- **k6 for the API.** Scripts replay realistic sessions (a question, a few tool rounds, a quiz) against the tutor
  endpoints with a fake model in place of the provider. The test then measures our own code, the usage limits and
  Redis, costs nothing, and does not hit the provider's rate limits. A separate, small run against the real provider
  checks its latency. Thresholds on p95 latency and error rate fail the CI job when a change makes things worse.
- **Lighthouse CI for the web**, with budgets for bundle size and Web Vitals on the main pages, so a heavy dependency
  or a slow page fails review instead of reaching learners.

## A queue in front of the model

Today each tutor request calls the model inside the HTTP request. The Anthropic SDK retries rate limits and server
errors a couple of times with backoff, and the usage limits cap how much work gets in. For a few reviewers that is all
the load control the app needs.

With high, uneven traffic, such as a whole school opening the tutor at the start of a class, the provider's limits on
requests and tokens per minute become the bottleneck, and direct calls start failing in bursts. Then model calls would
move behind a job queue:

- **Even throughput.** The API enqueues a job and workers consume it at the rate the provider allows, so a spike turns
  into a short wait instead of a wave of errors.
- **Retries with backoff and jitter** for rate limits, overloads and timeouts, owned by the queue instead of a request
  that may already be gone.
- **A dead-letter queue** for jobs that keep failing, so one poisoned request does not retry forever and can be
  inspected and replayed.
- **Idempotency keys** per job, so a retry never charges a budget or saves a message twice.
- **Asynchronous work off the request path.** Classifying explanations, updating the learner profile or running evals
  need no one waiting, and can run in the background at lower priority.
- **Streaming through the broker.** The learner still wants to read the answer as it is written, so workers would
  publish tokens to a Redis stream that the API relays to the browser over the same SSE connection.

BullMQ on the Redis the app already runs would be the first step; a managed queue such as Amazon SQS fits if the
platform lives on AWS. For this project it would add a broker to operate, workers to deploy and monitor, and new ways
to fail, all to smooth a load that will never arrive. That trade only makes sense with real traffic.
