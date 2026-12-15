import { randomUUID } from 'node:crypto'

import type { ModelDeadlines, ModelPort } from '@gravitum/ai'
import {
  ClassificationSchema,
  ClassifyRequestSchema,
  TurnRequestSchema,
  TutorErrorSchema,
  TutorStatusSchema,
  TUTOR_LIMITS,
  type TutorError,
} from '@gravitum/contracts/tutor'
import type { HttpBindings } from '@hono/node-server'
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import type { Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { streamSSE } from 'hono/streaming'
import type { Logger } from 'pino'
import proxyAddr from 'proxy-addr'

import type { ConversationSeal } from '#/tutor/conversation-seal.ts'
import { createRequestLog, type RequestLog } from '#/tutor/logging.ts'
import { createTutorService, type CommonRejection } from '#/tutor/tutor-service.ts'
import type { UsageLimits } from '#/tutor/usage-limits.ts'
import { visitorKey } from '#/tutor/visitor-key.ts'

type TutorEnv = { Bindings: HttpBindings; Variables: { visitor: string; log: RequestLog; requestId?: string } }

export type TutorDependencies = {
  readonly model: ModelPort | undefined
  readonly usage: UsageLimits
  readonly seal: ConversationSeal
  readonly trustProxy: string
  readonly logger: Logger
  readonly deadlines: ModelDeadlines
}

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: TutorErrorSchema } },
})

const turnRoute = createRoute({
  method: 'post',
  path: '/tutor/turn',
  tags: ['tutor'],
  summary: 'Run one tutor turn and stream its events',
  request: { body: { content: { 'application/json': { schema: TurnRequestSchema } }, required: true } },
  responses: {
    200: {
      description: 'Server-sent events: text-delta, seal, tool-calls, done or error. Each data field is a TurnEvent.',
      content: { 'text/event-stream': { schema: z.string() } },
    },
    409: errorResponse('The conversation history does not match its seal'),
    413: errorResponse('The request body is too large'),
    429: errorResponse('Too many requests, or the token budget of the window is spent'),
    503: errorResponse('The tutor model is not configured'),
  },
})

const classifyRoute = createRoute({
  method: 'post',
  path: '/tutor/classify',
  tags: ['tutor'],
  summary: 'Classify a free-text explanation against the misconception taxonomy',
  request: { body: { content: { 'application/json': { schema: ClassifyRequestSchema } }, required: true } },
  responses: {
    200: { description: 'The classification', content: { 'application/json': { schema: ClassificationSchema } } },
    413: errorResponse('The request body is too large'),
    429: errorResponse('Too many requests, or the token budget of the window is spent'),
    502: errorResponse('The model failed or did not return a valid classification'),
    503: errorResponse('The tutor model is not configured'),
  },
})

const statusRoute = createRoute({
  method: 'get',
  path: '/tutor/status',
  tags: ['tutor'],
  summary: "Whether real AI is connected, and the visitor's token budget in the current window",
  responses: {
    200: { description: 'Tutor status', content: { 'application/json': { schema: TutorStatusSchema } } },
  },
})

const TOO_LARGE: TutorError = { error: 'too_large' }

function respondCommonRejection(c: Context<TutorEnv>, rejected: CommonRejection) {
  if (rejected.kind === 'not_configured') return c.json(rejected.body, 503)

  c.header('Retry-After', String(rejected.retryAfterSeconds))

  return c.json(rejected.body, 429)
}

export function createTutorRoutes({ model, usage, seal, trustProxy, logger, deadlines }: TutorDependencies) {
  const routes = new OpenAPIHono<TutorEnv>()
  const service = createTutorService({ model, usage, seal, deadlines })
  const trusted = proxyAddr.compile(trustProxy.split(',').map(entry => entry.trim()))

  routes.use('/tutor/*', async (c, next) => {
    const requestId = c.get('requestId') ?? randomUUID()

    c.set('visitor', visitorKey(proxyAddr(c.env.incoming, trusted)))
    c.set('log', createRequestLog(logger, { requestId, route: c.req.path }))
    await next()
  })

  const limitBody = bodyLimit({ maxSize: TUTOR_LIMITS.requestBytes, onError: c => c.json(TOO_LARGE, 413) })

  routes.use('/tutor/turn', limitBody)
  routes.use('/tutor/classify', limitBody)

  routes.openapi(turnRoute, async c => {
    const started = await service.startTurn(c.var.visitor, c.req.valid('json'), c.var.log)

    if (started.kind === 'tampered') return c.json(started.body, 409)

    if (started.kind !== 'ready') return respondCommonRejection(c, started)

    const disconnected = new AbortController()
    const signal = AbortSignal.any([c.req.raw.signal, disconnected.signal])

    const response = streamSSE(c, async stream => {
      stream.onAbort(() => disconnected.abort())

      for await (const event of started.stream(signal)) {
        await stream.writeSSE({ event: event.type, data: JSON.stringify(event) }).catch(() => undefined)
      }
    })

    response.headers.set('Cache-Control', 'no-cache, no-transform')
    response.headers.set('X-Accel-Buffering', 'no')

    return response
  })

  routes.openapi(classifyRoute, async c => {
    const result = await service.classify(c.var.visitor, c.req.valid('json'), c.var.log, c.req.raw.signal)

    if (result.kind === 'ok') return c.json(result.classification, 200)

    if (result.kind === 'failed') return c.json(result.body, 502)

    return respondCommonRejection(c, result)
  })

  routes.openapi(statusRoute, async c => c.json(await service.status(c.var.visitor), 200))

  return routes
}
