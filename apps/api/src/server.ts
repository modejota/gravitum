import { env } from '@gravitum/env/api'
import { serve } from '@hono/node-server'

import { app } from '#/app.ts'

const server = serve({ fetch: app.fetch, port: env.API_PORT }, info => {
  console.log(`API listening on http://localhost:${info.port}`)
})

process.on('SIGTERM', () => server.close(() => process.exit()))
