import { HealthResponseSchema } from '@gravitum/contracts/health'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { app } from '#/app.ts'
import { connection } from '#/testing/connection.ts'

describe('app', () => {
  it('GIVEN the liveness probe, WHEN it is requested, THEN it answers a valid health body', async () => {
    const response = await app.request('/api/health')

    expect(response.status).toBe(200)
    expect(HealthResponseSchema.parse(await response.json())).toMatchObject({ status: 'ok' })
  })

  it('GIVEN any request, WHEN it is answered, THEN it carries a request id and the secure headers', async () => {
    const response = await app.request('/api/health')

    expect(response.headers.get('x-request-id')).toBeTruthy()
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('GIVEN the OpenAPI document, WHEN it is requested, THEN it describes the tutor and health routes', async () => {
    const document = z
      .object({ paths: z.record(z.string(), z.unknown()) })
      .parse(await (await app.request('/api/openapi.json')).json())

    expect(Object.keys(document.paths)).toEqual(
      expect.arrayContaining(['/api/health', '/api/tutor/turn', '/api/tutor/classify', '/api/tutor/status']),
    )
  })

  it('GIVEN the docs page, WHEN it is requested, THEN it is served as HTML', async () => {
    const response = await app.request('/api/docs')

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/html')
  })

  it('GIVEN an unknown route, WHEN it is requested, THEN it answers 404', async () => {
    expect((await app.request('/api/nothing-here')).status).toBe(404)
  })
})

const PRODUCTION_SECRET = 'a-production-secret-that-is-long-enough'

const BROWSER = { remote: '127.0.0.1', forwardedFor: '1.1.1.1' }

const StatusSchema = z.object({ ai: z.enum(['live', 'off']), quota: z.unknown() })

async function appWith(settings: Record<string, string>) {
  vi.resetModules()

  const defaults = { AI_API_KEY: '', AI_BASE_URL: '', REDIS_URL: '', TUTOR_UNLIMITED: '', TUTOR_SEAL_SECRET: '' }

  for (const [name, value] of Object.entries({ ...defaults, ...settings })) vi.stubEnv(name, value)

  return (await import('#/app.ts')).app
}

async function statusOf(configured: Awaited<ReturnType<typeof appWith>>) {
  const response = await configured.request('/api/tutor/status', {}, connection(BROWSER))

  return StatusSchema.parse(await response.json())
}

describe('app configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.doUnmock('ioredis')
    vi.restoreAllMocks()
  })

  it('GIVEN an API key, WHEN the app starts, THEN the tutor is live and the visitor has a token budget', async () => {
    const status = await statusOf(await appWith({ AI_API_KEY: 'sk-test' }))

    expect(status).toMatchObject({ ai: 'live', quota: { used: 0, resetsAt: null } })
  })

  it('GIVEN a local model URL and no key, WHEN the app starts, THEN the tutor is live', async () => {
    expect(await statusOf(await appWith({ AI_BASE_URL: 'http://localhost:1234' }))).toMatchObject({ ai: 'live' })
  })

  it('GIVEN neither a key nor a model URL, WHEN the app starts, THEN the tutor reports that AI is off', async () => {
    expect(await statusOf(await appWith({}))).toMatchObject({ ai: 'off' })
  })

  it('GIVEN the unlimited development switch, WHEN the app starts, THEN no token budget is reported', async () => {
    const status = await statusOf(await appWith({ AI_API_KEY: 'sk-test', TUTOR_UNLIMITED: 'true' }))

    expect(status).toMatchObject({ ai: 'live', quota: null })
  })

  it('GIVEN a Redis that cannot be reached, WHEN the app starts, THEN the tutor still answers with in-memory limits', async () => {
    vi.doMock('ioredis', async importOriginal => {
      const actual = await importOriginal<typeof import('ioredis')>()

      return {
        ...actual,
        Redis: class extends actual.Redis {
          constructor() {
            super({ lazyConnect: true, enableOfflineQueue: false, maxRetriesPerRequest: 1 })
          }
        },
      }
    })

    const status = await statusOf(await appWith({ AI_API_KEY: 'sk-test', REDIS_URL: 'redis://127.0.0.1:1' }))

    expect(status).toMatchObject({ ai: 'live', quota: { used: 0 } })
  })

  it('GIVEN development, WHEN a request arrives, THEN it is logged; in production it is not', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)

    await (await appWith({ NODE_ENV: 'development' })).request('/api/health')
    const developmentLines = log.mock.calls.length

    log.mockClear()
    await (await appWith({ NODE_ENV: 'production', TUTOR_SEAL_SECRET: PRODUCTION_SECRET })).request('/api/health')

    expect(developmentLines).toBeGreaterThan(0)
    expect(log).not.toHaveBeenCalled()
  })

  it('GIVEN production without a seal secret, WHEN the app starts, THEN it refuses to start', async () => {
    await expect(appWith({ NODE_ENV: 'production' })).rejects.toThrow(/TUTOR_SEAL_SECRET/)
  })

  it('GIVEN development without a seal secret, WHEN the app starts, THEN it warns that conversations end on restart', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)

    await appWith({ NODE_ENV: 'development' })

    expect(write.mock.calls.some(([line]) => String(line).includes('seal_secret_ephemeral'))).toBe(true)
  })

  it('GIVEN retired keys in the environment, WHEN the app starts, THEN it reads them as rotation keys', async () => {
    const retired = 'k0:' + 'r'.repeat(32)

    await expect(
      appWith({ TUTOR_SEAL_SECRET: PRODUCTION_SECRET, TUTOR_SEAL_KEY_ID: 'k1', TUTOR_SEAL_PREVIOUS_KEYS: retired }),
    ).resolves.toBeDefined()
    await expect(appWith({ TUTOR_SEAL_PREVIOUS_KEYS: 'no-secret' })).rejects.toThrow('Invalid environment variables')
  })
})
