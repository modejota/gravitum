import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

import { loadRootEnv } from '#/load-root-env.ts'

loadRootEnv()

export const env = createEnv({
  server: {
    API_URL: z.url().default('http://localhost:8787'),
  },
  client: {},
  runtimeEnv: {
    API_URL: process.env['API_URL'],
  },
  emptyStringAsUndefined: true,
})
