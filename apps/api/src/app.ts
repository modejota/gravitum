import { randomBytes } from 'node:crypto'

import { createConfiguredModel } from '@gravitum/ai'
import { HealthResponseSchema } from '@gravitum/contracts/health'
import { env, type ApiEnv } from '@gravitum/env/api'
import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import { logger } from 'hono/logger'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import { Redis } from 'ioredis'
import type { Logger } from 'pino'

import { createConversationSeal, type SealKeys } from '#/tutor/conversation-seal.ts'
import { createLogger } from '#/tutor/logging.ts'
import { createTutorRoutes } from '#/tutor/routes.ts'
import { createUsageLimits, UNLIMITED_USAGE } from '#/tutor/usage-limits.ts'

const API_VERSION = '0.0.0'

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

function sealKeys(config: ApiEnv, apiLogger: Logger): SealKeys {
  if (config.TUTOR_SEAL_SECRET === undefined) {
    apiLogger.warn({ event: 'seal_secret_ephemeral' })

    return { current: { id: config.TUTOR_SEAL_KEY_ID, secret: randomBytes(32).toString('base64url') }, previous: [] }
  }

  return {
    current: { id: config.TUTOR_SEAL_KEY_ID, secret: config.TUTOR_SEAL_SECRET },
    previous: config.TUTOR_SEAL_PREVIOUS_KEYS,
  }
}

export function createApp(config: ApiEnv = env) {
  const apiLogger = createLogger()

  const model = createConfiguredModel({
    baseUrl: config.AI_BASE_URL,
    apiKey: config.AI_API_KEY,
    model: config.AI_MODEL,
    scopeModel: config.AI_SCOPE_MODEL,
  })

  const deadlines = {
    requestMs: config.AI_REQUEST_TIMEOUT_MS,
    firstTokenMs: config.AI_FIRST_TOKEN_TIMEOUT_MS,
    stallMs: config.AI_STALL_TIMEOUT_MS,
    turnMs: config.AI_TURN_TIMEOUT_MS,
  }

  const redis = config.REDIS_URL
    ? new Redis(config.REDIS_URL, { enableOfflineQueue: false, maxRetriesPerRequest: 1 })
    : undefined

  const tutor = createTutorRoutes({
    model,
    logger: apiLogger,
    deadlines,
    usage: config.TUTOR_UNLIMITED ? UNLIMITED_USAGE : createUsageLimits(redis),
    seal: createConversationSeal(sealKeys(config, apiLogger)),
    trustProxy: config.TRUST_PROXY,
  })

  const app = new OpenAPIHono().basePath('/api')

  if (config.NODE_ENV !== 'production') {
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

  return app
}
