import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

import { loadRootEnv } from '#/load-root-env.ts'

loadRootEnv()

export const env = createEnv({
  server: {
    CI: z.stringbool().default(false),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})
