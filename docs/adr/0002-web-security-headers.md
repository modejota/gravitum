# 0002. Web security headers

- **Status:** Accepted
- **Type:** Technical
- **Date:** 2026-12-15
- **Related:** [0001](0001-ai-tutor.md)

## Context

The web uses `cacheComponents` with static and prerendered pages. A Content Security Policy with nonces needs fresh HTML
on every request, which would throw that cache away.

### Constraints

- **Imposed:** none from the brief.
- **Chosen:** keep every page static.

## Decision

`next.config.ts` adds these headers to every route through `headers()`:

- `Content-Security-Policy` without nonces: `default-src 'self'`; `script-src 'self' 'unsafe-inline'`;
  `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `font-src 'self' data:`; `worker-src 'self' blob:`;
  `connect-src 'self'`; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`.
- In development only, `'unsafe-eval'` in `script-src` and `ws:` in `connect-src`, which hot reload and the React dev
  tools need. `next build` fixes the headers, and the mode comes from `NODE_ENV` through `@gravitum/env/web`, so a
  production build never carries them.
- `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, and a `Permissions-Policy` that
  denies camera, microphone, geolocation, payment, USB and Bluetooth.

Zod 4 probes whether it can compile validators with `Function("")`, which the policy blocks. Instead of allowing
`'unsafe-eval'`, `instrumentation-client.ts` sets Zod to `jitless` before the app loads.

## Alternatives considered

| Option                           | Why not                                                                  |
| -------------------------------- | ------------------------------------------------------------------------ |
| A CSP with nonces                | Renders every page per request and loses static rendering.               |
| Allowing `'unsafe-eval'` for Zod | Weakens the policy for a feature probe; `jitless` costs nothing visible. |

## Consequences

- **Gains:** static pages and a policy that blocks objects, frames, outside forms and outside connections. The API is
  only reachable on the same origin, since `/api` goes through Next's rewrite.
- **Costs we accept:** `'unsafe-inline'` in `script-src` weakens the defense against injected scripts. Next emits inline
  scripts for hydration, and nonces would cost static rendering.
- **Revisit if:** Next supports hashes or nonces on statically rendered pages.

## Verification

Checked by hand with the production build in Chromium on the home page, `/gravity`, `/orbits`, the explorer (with its
Web Worker), an orbit and the bibliography. No scripts, styles, images, fonts or workers were blocked, and the console
was clean.
