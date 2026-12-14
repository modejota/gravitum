import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

import { loadRootEnv } from '#/load-root-env.ts'

loadRootEnv()

const ANTHROPIC_SCOPE_MODEL = 'claude-haiku-5-5'

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
    AI_BASE_URL: z.url().optional(),
    AI_API_KEY: z.string().min(1).optional(),
    AI_MODEL: z.string().min(1).default('claude-opus-5-5'),
    AI_SCOPE_MODEL: z.string().min(1).optional(),
    REDIS_URL: z.url().optional(),
    TRUST_PROXY: z.string().min(1).default('loopback, uniquelocal'),
    TUTOR_SEAL_SECRET: z.string().min(32).optional(),
    TUTOR_UNLIMITED: z.stringbool().default(false),
  },
  createFinalSchema: shape =>
    z.object(shape).transform(values => ({
      ...values,
      AI_SCOPE_MODEL:
        values.AI_SCOPE_MODEL ?? (values.AI_BASE_URL === undefined ? ANTHROPIC_SCOPE_MODEL : values.AI_MODEL),
    })),
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

if (env.TUTOR_UNLIMITED && env.NODE_ENV === 'production') {
  throw new Error('TUTOR_UNLIMITED only exists for development; remove it from the production environment.')
}
