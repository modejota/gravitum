import { HealthResponseSchema } from '@gravitum/contracts/health'
import { env } from '@gravitum/env/api'
import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import { logger } from 'hono/logger'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'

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

export const app = new OpenAPIHono().basePath('/api')

if (env.NODE_ENV !== 'production') {
  app.use(logger())
}

app.use(requestId())

app.use(secureHeaders())

app.openapi(healthRoute, c => c.json({ status: 'ok' as const, version: API_VERSION, uptime: process.uptime() }, 200))

app.doc31('/openapi.json', {
  openapi: '3.1.0',
  info: { title: 'Gravitum API', version: API_VERSION },
  servers: [{ url: '/' }],
})

app.get('/docs', Scalar({ url: '/api/openapi.json', pageTitle: 'Gravitum API' }))
