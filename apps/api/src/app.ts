import { randomBytes } from 'node:crypto'

import { createModelClient, createModelPort, isModelConfigured } from '@gravitum/ai'
import { HealthResponseSchema } from '@gravitum/contracts/health'
import { env } from '@gravitum/env/api'
import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import { logger } from 'hono/logger'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import { Redis } from 'ioredis'

import { createConversationSeal, type SealKeys } from '#/tutor/conversation-seal.ts'
import { createLogger } from '#/tutor/logging.ts'
import { createTutorRoutes } from '#/tutor/routes.ts'
import { createUsageLimits, UNLIMITED_USAGE } from '#/tutor/usage-limits.ts'

const API_VERSION = '0.0.0'

const apiLogger = createLogger()

function sealKeys(): SealKeys {
  if (env.TUTOR_SEAL_SECRET === undefined) {
    apiLogger.warn({ event: 'seal_secret_ephemeral' })

    return { current: { id: env.TUTOR_SEAL_KEY_ID, secret: randomBytes(32).toString('base64url') }, previous: [] }
  }

  return {
    current: { id: env.TUTOR_SEAL_KEY_ID, secret: env.TUTOR_SEAL_SECRET },
    previous: env.TUTOR_SEAL_PREVIOUS_KEYS,
  }
}

const aiConfig = {
  baseUrl: env.AI_BASE_URL,
  apiKey: env.AI_API_KEY,
  model: env.AI_MODEL,
  scopeModel: env.AI_SCOPE_MODEL,
}

const deadlines = {
  requestMs: env.AI_REQUEST_TIMEOUT_MS,
  firstTokenMs: env.AI_FIRST_TOKEN_TIMEOUT_MS,
  stallMs: env.AI_STALL_TIMEOUT_MS,
  turnMs: env.AI_TURN_TIMEOUT_MS,
}

const model = isModelConfigured(aiConfig) ? createModelPort(createModelClient(aiConfig), aiConfig) : undefined

const redis = env.REDIS_URL
  ? new Redis(env.REDIS_URL, { enableOfflineQueue: false, maxRetriesPerRequest: 1 })
  : undefined

const tutor = createTutorRoutes({
  model,
  logger: apiLogger,
  deadlines,
  usage: env.TUTOR_UNLIMITED ? UNLIMITED_USAGE : createUsageLimits(redis),
  seal: createConversationSeal(sealKeys()),
  trustProxy: env.TRUST_PROXY,
})

const healthRoute = createRoute({
  method: 'get',
  path: '/health',
  tags: ['system'],
  summary: 'Liveness probe',
  responses: {
    200: {
      description: 'The API is up',
      content: { 'application/json': { schema: HealthResponseSchema } },
    },
  },
})

export const app = new OpenAPIHono().basePath('/api')

if (env.NODE_ENV !== 'production') {
  app.use(logger())
}

app.use(requestId())

app.use(secureHeaders())

app.openapi(healthRoute, c => c.json({ status: 'ok' as const, version: API_VERSION, uptime: process.uptime() }, 200))

app.route('/', tutor)

app.doc31('/openapi.json', {
  openapi: '3.1.0',
  info: { title: 'Gravitum API', version: API_VERSION },
  servers: [{ url: '/' }],
})

app.get('/docs', Scalar({ url: '/api/openapi.json', pageTitle: 'Gravitum API' }))
