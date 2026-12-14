import { env } from '@gravitum/env/api'
import { serve } from '@hono/node-server'

import { createApp } from '#/app.ts'

const app = createApp(env)

const server = serve({ fetch: app.fetch, port: env.API_PORT }, info => {
  console.log(`API listening on http://localhost:${info.port}`)
})

const shutdown = () => {
  server.close(() => process.exit())

  if ('closeAllConnections' in server) server.closeAllConnections()
}

process.on('SIGINT', shutdown)

process.on('SIGTERM', shutdown)
