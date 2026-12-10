import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

import { loadRootEnv } from '#/load-root-env.ts'

loadRootEnv()

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})
