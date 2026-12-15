import { Redis } from 'ioredis'
import { afterEach, describe, expect, it } from 'vitest'

import { createRedisClient, REDIS_COMMAND_TIMEOUT_MS } from '#/tutor/redis-client.ts'
import { createUsageRepository, type BucketReading, type UsageWindows } from '#/tutor/usage-repository.ts'

const windows: UsageWindows = {
  requests: { points: 10, duration: 60 },
  visitorTokens: { points: 200, duration: 3600 },
  visitorDailyTokens: { points: 1000, duration: 86_400 },
  globalTokens: { points: 1000, duration: 86_400 },
}

const clients: Redis[] = []

afterEach(() => {
  for (const client of clients.splice(0)) client.disconnect()
})

function unreachable() {
  const client = createRedisClient('redis://127.0.0.1:1', { lazyConnect: true })

  clients.push(client)

  return client
}

const sharedBucket: BucketReading = {
  consumedPoints: 100,
  msBeforeNext: 60_000,
  resetsAt: Date.now() + 60_000,
  local: false,
}

describe('usage repository without a reachable Redis', () => {
  it('GIVEN a reservation held in Redis, WHEN Redis is unreachable at refund time, THEN the refund is skipped and local counters are untouched', async () => {
    const repository = createUsageRepository(unreachable(), windows)
    const local = await repository.reserveTokens('student', 80)

    await repository.refundTokens('student', 100, {
      visitor: sharedBucket,
      visitorDaily: sharedBucket,
      global: sharedBucket,
    })

    expect(local.visitor.local).toBe(true)
    expect((await repository.reserveTokens('student', 0)).visitor.consumedPoints).toBe(80)
  })

  it('GIVEN a reservation held locally, WHEN it is refunded for more than is left, THEN the counter stops at zero', async () => {
    const repository = createUsageRepository(undefined, windows)
    const reserved = await repository.reserveTokens('student', 80)

    await repository.refundTokens('student', 500, reserved)

    expect((await repository.reserveTokens('student', 0)).visitor.consumedPoints).toBe(0)
  })
})

describe('Redis client', () => {
  it('GIVEN the shared client factory, WHEN a client is created, THEN it fails fast instead of queueing or hanging', () => {
    const client = createRedisClient('redis://127.0.0.1:1', { lazyConnect: true })

    clients.push(client)

    expect(client.options).toMatchObject({
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      commandTimeout: REDIS_COMMAND_TIMEOUT_MS,
    })
  })
})
