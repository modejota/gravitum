import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

import { loadRootEnv } from '#/load-root-env.ts'

loadRootEnv()

const ANTHROPIC_SCOPE_MODEL = 'claude-haiku-5-5'

const DURATION_MS = z.coerce.number().int().min(1000).max(600_000)

const SEAL_KEY_ID = z.string().regex(/^[\w-]{1,16}$/)

const SEAL_SECRET = z.string().min(32)

const CommaList = z.string().transform(list => list.split(',').map(entry => entry.trim()))

const PreviousSealKeys = CommaList.pipe(
  z.array(
    z
      .string()
      .transform(entry => {
        const colon = entry.indexOf(':')

        return colon === -1 ? [entry] : [entry.slice(0, colon), entry.slice(colon + 1)]
      })
      .pipe(z.tuple([SEAL_KEY_ID, SEAL_SECRET]))
      .transform(([id, secret]) => ({ id, secret })),
  ),
)

const TrustedProxies = CommaList.pipe(
  z
    .array(z.union([z.enum(['loopback', 'linklocal', 'uniquelocal']), z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()]))
    .min(1),
)

export function parseApiEnv(runtimeEnv: Record<string, string | undefined> = process.env) {
  const parsed = createEnv({
    server: {
      NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
      API_PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
      AI_BASE_URL: z.url().optional(),
      AI_API_KEY: z.string().min(1).optional(),
      AI_MODEL: z.string().min(1).default('claude-haiku-5-5'),
      AI_SCOPE_MODEL: z.string().min(1).optional(),
      AI_REQUEST_TIMEOUT_MS: DURATION_MS.default(90_000),
      AI_FIRST_TOKEN_TIMEOUT_MS: DURATION_MS.default(30_000),
      AI_STALL_TIMEOUT_MS: DURATION_MS.default(20_000),
      AI_TURN_TIMEOUT_MS: DURATION_MS.default(150_000),
      REDIS_URL: z.url().optional(),
      TEST_REDIS_URL: z.url().optional(),
      TRUST_PROXY: TrustedProxies.default(['loopback', 'uniquelocal']),
      TUTOR_SEAL_SECRET: SEAL_SECRET.optional(),
      TUTOR_SEAL_KEY_ID: SEAL_KEY_ID.default('k1'),
      TUTOR_SEAL_PREVIOUS_KEYS: PreviousSealKeys.default([]),
      TUTOR_UNLIMITED: z.stringbool().default(false),
    },
    createFinalSchema: shape =>
      z.object(shape).transform(values => ({
        ...values,
        AI_SCOPE_MODEL:
          values.AI_SCOPE_MODEL ?? (values.AI_BASE_URL === undefined ? ANTHROPIC_SCOPE_MODEL : values.AI_MODEL),
      })),
    runtimeEnv,
    emptyStringAsUndefined: true,
  })

  if (parsed.NODE_ENV === 'production') {
    if (parsed.TUTOR_UNLIMITED) {
      throw new Error('TUTOR_UNLIMITED only exists for development; remove it from the production environment.')
    }

    if (parsed.TUTOR_SEAL_SECRET === undefined) {
      throw new Error(
        'TUTOR_SEAL_SECRET is required in production so open conversations survive restarts and replicas.',
      )
    }

    if (parsed.REDIS_URL === undefined) {
      throw new Error('REDIS_URL is required in production so every instance shares the same usage limits.')
    }
  }

  return parsed
}

export type ApiEnv = ReturnType<typeof parseApiEnv>

export const env = parseApiEnv()
