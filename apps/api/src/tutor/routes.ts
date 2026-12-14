import { randomUUID } from 'node:crypto'

import {
  classifyExplanation,
  ClassificationFailedError,
  continuesToolRound,
  describeModelError,
  runTutorTurn,
  withDeadlines,
} from '@gravitum/ai'
import type { ModelDeadlines, ModelPort } from '@gravitum/ai'
import {
  assistantMessage,
  ClassificationSchema,
  ClassifyRequestSchema,
  TurnEventSchema,
  TurnRequestSchema,
  TutorErrorSchema,
  TutorStatusSchema,
  TUTOR_LIMITS,
  type ClientToolCall,
  type TurnEvent,
  type TurnRequest,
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
import { createRequestLog, withModelLogging, type RequestLog, type RequestOutcome } from '#/tutor/logging.ts'
import type { Admission, Turn, UsageLimits } from '#/tutor/usage-limits.ts'

type TutorEnv = { Bindings: HttpBindings; Variables: { visitor: string; log: RequestLog } }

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
      content: { 'text/event-stream': { schema: z.string().meta({ description: TurnEventSchema.description ?? '' }) } },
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

const NOT_CONFIGURED: TutorError = { error: 'not_configured' }

const TOO_LARGE: TutorError = { error: 'too_large' }

const TAMPERED: TutorError = { error: 'tampered' }

function rejection(admission: Exclude<Admission, { kind: 'admitted' }>): TutorError {
  const retryAfter = admission.retryAfterSeconds

  if (admission.kind === 'rate_limited') return { error: 'rate_limited', retryAfter }

  return { error: admission.scope === 'global' ? 'global_quota_exhausted' : 'quota_exhausted', retryAfter }
}

async function* sealedTurn(model: ModelPort, request: TurnRequest, seal: ConversationSeal, signal: AbortSignal) {
  let text = ''

  for await (const event of runTutorTurn(model, request, signal)) {
    if (event.type === 'text-delta') text += event.text

    if (event.type === 'done' || event.type === 'tool-calls') {
      const calls: readonly ClientToolCall[] = event.type === 'tool-calls' ? event.calls : []
      const reply = assistantMessage(text, calls)

      if (reply) yield { type: 'seal', seal: seal.sign([...request.messages, reply]) } satisfies TurnEvent
    }

    yield event
  }
}

function outcomeOf(event: TurnEvent): RequestOutcome | undefined {
  if (event.type === 'error') return 'error'

  if (event.type === 'tool-calls') return 'ok'

  if (event.type !== 'done') return undefined

  if (event.reason === 'off_topic') return 'off_topic'

  return event.reason === 'refusal' ? 'refused' : 'ok'
}

export function createTutorRoutes({ model, usage, seal, trustProxy, logger, deadlines }: TutorDependencies) {
  const routes = new OpenAPIHono<TutorEnv>()
  const trusted = proxyAddr.compile(trustProxy.split(',').map(entry => entry.trim()))

  routes.use('/tutor/*', async (c, next) => {
    c.set('visitor', proxyAddr(c.env.incoming, trusted))
    c.set('log', createRequestLog(logger, { requestId: randomUUID(), route: c.req.path }))
    await next()
  })

  const limitBody = bodyLimit({ maxSize: TUTOR_LIMITS.requestBytes, onError: c => c.json(TOO_LARGE, 413) })

  routes.use('/tutor/turn', limitBody)
  routes.use('/tutor/classify', limitBody)

  const prepareModel = (c: Context<TutorEnv>, base: ModelPort) => {
    const bounded = withDeadlines(base, deadlines)

    return {
      model: usage.meter(withModelLogging(bounded, c.var.log), c.var.visitor),
      close: () => bounded.close(),
    }
  }

  const refusal = async (c: Context<TutorEnv>, turn: Turn) => {
    const verdict = await usage.admit(c.var.visitor, turn)

    if (verdict.kind === 'admitted') return undefined

    c.var.log.tutorRequest('limited')
    c.header('Retry-After', String(verdict.retryAfterSeconds))

    return c.json(rejection(verdict), 429)
  }

  routes.openapi(turnRoute, async c => {
    if (!model) {
      c.var.log.tutorRequest('unavailable')

      return c.json(NOT_CONFIGURED, 503)
    }

    const request = c.req.valid('json')

    if (!seal.covers(request.messages, request.seal)) {
      c.var.log.tutorRequest('tampered')

      return c.json(TAMPERED, 409)
    }

    const refused = await refusal(c, continuesToolRound(request.messages) ? 'continuation' : 'question')

    if (refused) return refused

    const turnModel = prepareModel(c, model)

    const disconnected = new AbortController()
    const signal = AbortSignal.any([c.req.raw.signal, disconnected.signal])

    const response = streamSSE(c, async stream => {
      stream.onAbort(() => disconnected.abort())

      let outcome: RequestOutcome | undefined

      try {
        for await (const event of sealedTurn(turnModel.model, request, seal, signal)) {
          outcome = outcomeOf(event) ?? outcome
          await stream.writeSSE({ event: event.type, data: JSON.stringify(event) })
        }
      } catch {
        if (!signal.aborted) {
          outcome = 'error'
          const failed: TurnEvent = { type: 'error', code: 'failed' }

          await stream.writeSSE({ event: failed.type, data: JSON.stringify(failed) }).catch(() => undefined)
        }
      } finally {
        turnModel.close()
        c.var.log.tutorRequest(outcome ?? 'aborted')
      }
    })

    response.headers.set('Cache-Control', 'no-cache, no-transform')
    response.headers.set('X-Accel-Buffering', 'no')

    return response
  })

  routes.openapi(classifyRoute, async c => {
    if (!model) {
      c.var.log.tutorRequest('unavailable')

      return c.json(NOT_CONFIGURED, 503)
    }

    const refused = await refusal(c, 'question')

    if (refused) return refused

    const signal = c.req.raw.signal
    const turnModel = prepareModel(c, model)

    try {
      const classification = await classifyExplanation(turnModel.model, c.req.valid('json'), signal)

      c.var.log.tutorRequest('ok')

      return c.json(classification, 200)
    } catch (error) {
      c.var.log.tutorRequest(signal.aborted ? 'aborted' : 'error')

      if (error instanceof ClassificationFailedError) {
        return c.json({ error: 'classification_failed' as const }, 502)
      }

      return c.json({ error: describeModelError(error).code }, 502)
    } finally {
      turnModel.close()
    }
  })

  routes.openapi(statusRoute, async c =>
    c.json({ ai: model ? ('live' as const) : ('off' as const), quota: await usage.quota(c.var.visitor) }, 200),
  )

  return routes
}
