import { collectReply, type ModelPort, type ModelRequest } from '@gravitum/ai'
import { FAKE_USAGE, fakeModel, textStep } from '@gravitum/ai/testing'
import { Redis } from 'ioredis'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createUsageLimits, TUTOR_USAGE_POLICY, UNLIMITED_USAGE, type UsagePolicy } from '#/tutor/usage-limits.ts'

const request: ModelRequest = {
  purpose: 'turn',
  system: [],
  messages: [],
  tools: [],
  maxTokens: 10,
  signal: new AbortController().signal,
}

const SPENT_PER_CALL = FAKE_USAGE.inputTokens + FAKE_USAGE.outputTokens

const policy: UsagePolicy = {
  requests: { points: 3, duration: 60 },
  visitorTokens: { points: 200, duration: 3600 },
  globalTokens: { points: 300, duration: 86_400 },
  continuationGrace: 0.5,
}

type Limits = ReturnType<typeof createUsageLimits>

function inOrder(times: number, task: () => Promise<unknown>) {
  return Array.from({ length: times }).reduce<Promise<unknown>>(previous => previous.then(task), Promise.resolve())
}

async function spend(limits: Limits, visitor: string, calls: number) {
  const { port } = fakeModel(Array.from({ length: calls }, () => textStep('Hola')))
  const metered = limits.meter(port, visitor)

  await inOrder(calls, () => collectReply(metered.stream(request)))
}

function asking(limits: Limits, visitor: string, times: number) {
  return inOrder(times, () => limits.admit(visitor, 'question'))
}

const START = new Date('2026-01-01T00:00:00Z')

beforeEach(() => {
  vi.useFakeTimers({ now: START })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('usage limits', () => {
  it('GIVEN a new visitor, WHEN admitted, THEN it is let in and its quota is untouched', async () => {
    const limits = createUsageLimits(undefined, policy)

    expect(await limits.admit('new', 'question')).toEqual({ kind: 'admitted' })
    expect(await limits.quota('new')).toEqual({ limit: 200, used: 0, resetsAt: null })
  })

  it('GIVEN a visitor over the request limit, WHEN it asks again, THEN it is told how long to wait', async () => {
    const limits = createUsageLimits(undefined, policy)

    await asking(limits, 'eager', 3)

    const verdict = await limits.admit('eager', 'question')

    expect(verdict).toEqual({ kind: 'rate_limited', retryAfterSeconds: 60 })
    expect(await limits.admit('someone-else', 'question')).toEqual({ kind: 'admitted' })
  })

  it('GIVEN tokens spent by a model call, WHEN the quota is read, THEN it shows the bill and when the window resets', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 1)

    const quota = await limits.quota('student')

    expect(quota).toEqual({ limit: 200, used: SPENT_PER_CALL, resetsAt: '2026-01-01T01:00:00.000Z' })
  })

  it('GIVEN a visitor over the request limit, WHEN part of the window passes, THEN the wait shrinks and, once it ends, the visitor is let in again', async () => {
    const limits = createUsageLimits(undefined, policy)

    await asking(limits, 'eager', 3)
    vi.advanceTimersByTime(20_000)

    expect(await limits.admit('eager', 'question')).toEqual({ kind: 'rate_limited', retryAfterSeconds: 40 })

    vi.advanceTimersByTime(40_001)

    expect(await limits.admit('eager', 'question')).toEqual({ kind: 'admitted' })
  })

  it('GIVEN a visitor that spent its budget, WHEN the token window ends, THEN it can ask again and its quota starts over', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 2)
    vi.advanceTimersByTime(3600 * 1000 + 1)

    expect(await limits.admit('student', 'question')).toEqual({ kind: 'admitted' })
    expect(await limits.quota('student')).toEqual({ limit: 200, used: 0, resetsAt: null })
  })

  it('GIVEN a visitor refused for its budget, WHEN refused, THEN it is told the seconds left in its window', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 2)
    vi.advanceTimersByTime(600_000)

    expect(await limits.admit('student', 'question')).toEqual({
      kind: 'quota_exhausted',
      scope: 'visitor',
      retryAfterSeconds: 3000,
    })
  })

  it('GIVEN a visitor over even the continuation grace, WHEN it continues a tool round, THEN it is refused', async () => {
    const limits = createUsageLimits(undefined, { ...policy, visitorTokens: { points: 200, duration: 3600 } })

    await spend(limits, 'student', 3)

    expect(await limits.admit('student', 'continuation')).toMatchObject({ kind: 'quota_exhausted', scope: 'visitor' })
  })

  it('GIVEN a visitor with budget left, WHEN it asks several questions, THEN every request still counts against its rate limit', async () => {
    const limits = createUsageLimits(undefined, policy)

    await asking(limits, 'student', 3)

    expect(await limits.admit('student', 'continuation')).toMatchObject({ kind: 'rate_limited' })
  })

  it('GIVEN a model call that fails, WHEN it is metered, THEN nothing is charged to the visitor', async () => {
    const limits = createUsageLimits(undefined, policy)

    const failing: ModelPort = {
      stream: () => ({
        [Symbol.asyncIterator]: () => ({ next: () => Promise.reject(new Error('boom')) }),
      }),
    }

    await expect(collectReply(limits.meter(failing, 'student').stream(request))).rejects.toThrow('boom')

    expect(await limits.quota('student')).toMatchObject({ used: 0, resetsAt: null })
  })

  it('GIVEN a metered model, WHEN it streams text, THEN the deltas pass through untouched', async () => {
    const limits = createUsageLimits(undefined, policy)
    const { port } = fakeModel([textStep('Hola', ' mundo')])
    const deltas: string[] = []

    for await (const chunk of limits.meter(port, 'student').stream(request)) {
      if (chunk.type === 'text') deltas.push(chunk.text)
    }

    expect(deltas).toEqual(['Hola', ' mundo'])
  })

  it('GIVEN a Redis that is down, WHEN visitors are admitted, THEN the in-memory limiter keeps enforcing the limits', async () => {
    const redis = new Redis({ lazyConnect: true, enableOfflineQueue: false, maxRetriesPerRequest: 1 })
    const limits = createUsageLimits(redis, policy)

    await asking(limits, 'eager', 3)

    expect(await limits.admit('eager', 'question')).toMatchObject({ kind: 'rate_limited' })
    expect(await limits.admit('someone-else', 'question')).toEqual({ kind: 'admitted' })

    redis.disconnect()
  })

  it('GIVEN a visitor that spent its budget, WHEN it asks a new question, THEN it is refused, but a continuation still gets its grace', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 2)

    expect(await limits.admit('student', 'question')).toMatchObject({ kind: 'quota_exhausted', scope: 'visitor' })
    expect(await limits.admit('student', 'continuation')).toEqual({ kind: 'admitted' })
  })

  it('GIVEN a quota overspent by a visitor, WHEN it is read, THEN the used amount is capped at the limit', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 3)

    expect(await limits.quota('student')).toMatchObject({ limit: 200, used: 200 })
  })

  it('GIVEN the whole site over its budget, WHEN any visitor asks, THEN everyone is refused with the global scope', async () => {
    const limits = createUsageLimits(undefined, { ...policy, visitorTokens: { points: 10_000, duration: 3600 } })

    await spend(limits, 'one', 2)
    await spend(limits, 'two', 1)

    expect(await limits.admit('three', 'question')).toMatchObject({ kind: 'quota_exhausted', scope: 'global' })
  })

  it('GIVEN the default policy, WHEN created, THEN a fresh visitor has the documented token allowance', async () => {
    const quota = await createUsageLimits(undefined, TUTOR_USAGE_POLICY).quota('fresh')

    expect(quota).toEqual({ limit: TUTOR_USAGE_POLICY.visitorTokens.points, used: 0, resetsAt: null })
  })
})

describe('UNLIMITED_USAGE', () => {
  it('GIVEN unlimited usage, WHEN a visitor asks, THEN it is always admitted, unmetered and has no quota', async () => {
    const { port } = fakeModel([])

    expect(await UNLIMITED_USAGE.admit('anyone', 'question')).toEqual({ kind: 'admitted' })
    expect(UNLIMITED_USAGE.meter(port, 'anyone')).toBe(port)
    expect(await UNLIMITED_USAGE.quota('anyone')).toBeNull()
  })
})
