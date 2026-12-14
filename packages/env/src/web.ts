import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

import { loadRootEnv } from '#/load-root-env.ts'

loadRootEnv()

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_URL: z.url().default('http://localhost:8787'),
    ALLOWED_DEV_ORIGINS: z
      .string()
      .default('')
      .transform(origins =>
        origins
          .split(',')
          .map(origin => origin.trim())
          .filter(Boolean),
      ),
  },
  client: {},
  runtimeEnv: {
    NODE_ENV: process.env['NODE_ENV'],
    API_URL: process.env['API_URL'],
    ALLOWED_DEV_ORIGINS: process.env['ALLOWED_DEV_ORIGINS'],
  },
  emptyStringAsUndefined: true,
})
