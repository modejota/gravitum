import { collectReply, turnCallBounds, type ModelChunk, type ModelPort, type ModelRequest } from '@gravitum/ai'
import { FAKE_USAGE, fakeModel, textStep } from '@gravitum/ai/testing'
import type { TurnRequest } from '@gravitum/contracts/tutor'
import { Redis } from 'ioredis'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createUsageLimits,
  reservationFor,
  TUTOR_USAGE_POLICY,
  UNLIMITED_USAGE,
  type UsagePolicy,
} from '#/tutor/usage-limits.ts'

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
  visitorDailyTokens: { points: 1000, duration: 86_400 },
  globalTokens: { points: 300, duration: 86_400 },
  continuationGrace: 0.5,
}

type Limits = ReturnType<typeof createUsageLimits>

function inOrder(times: number, task: () => Promise<unknown>) {
  return Array.from({ length: times }).reduce<Promise<unknown>>(previous => previous.then(task), Promise.resolve())
}

async function admitted(limits: Limits, visitor: string, estimatedTokens = 0) {
  const admission = await limits.admit(visitor, 'question', estimatedTokens)

  if (admission.kind !== 'admitted') throw new Error(`Not admitted: ${admission.kind}`)

  return admission.reservation
}

async function spend(limits: Limits, visitor: string, calls: number) {
  const { port } = fakeModel(Array.from({ length: calls }, () => textStep('Hola')))
  const reservation = await admitted(limits, visitor)
  const metered = reservation.meter(port)

  await inOrder(calls, () => collectReply(metered.stream(request)))
}

function asking(limits: Limits, visitor: string, times: number) {
  return inOrder(times, () => limits.admit(visitor, 'question', 0))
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

    expect(await limits.admit('new', 'question', 0)).toMatchObject({ kind: 'admitted' })
    expect(await limits.quota('new')).toMatchObject({ limit: 200, used: 0 })
  })

  it('GIVEN a visitor over the request limit, WHEN it asks again, THEN it is told how long to wait', async () => {
    const limits = createUsageLimits(undefined, policy)

    await asking(limits, 'eager', 3)

    const verdict = await limits.admit('eager', 'question', 0)

    expect(verdict).toEqual({ kind: 'rate_limited', retryAfterSeconds: 60 })
    expect(await limits.admit('someone-else', 'question', 0)).toMatchObject({ kind: 'admitted' })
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

    expect(await limits.admit('eager', 'question', 0)).toEqual({ kind: 'rate_limited', retryAfterSeconds: 40 })

    vi.advanceTimersByTime(40_001)

    expect(await limits.admit('eager', 'question', 0)).toMatchObject({ kind: 'admitted' })
  })

  it('GIVEN a visitor that spent its budget, WHEN the token window ends, THEN it can ask again and its quota starts over', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 2)
    vi.advanceTimersByTime(3600 * 1000 + 1)

    expect(await limits.admit('student', 'question', 0)).toMatchObject({ kind: 'admitted' })
    expect(await limits.quota('student')).toMatchObject({ limit: 200, used: 0 })
  })

  it('GIVEN a visitor refused for its budget, WHEN refused, THEN it is told the seconds left in its window', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 2)
    vi.advanceTimersByTime(600_000)

    expect(await limits.admit('student', 'question', 0)).toEqual({
      kind: 'quota_exhausted',
      scope: 'visitor',
      retryAfterSeconds: 3000,
    })
  })

  it('GIVEN a visitor over even the continuation grace, WHEN it continues a tool round, THEN it is refused', async () => {
    const limits = createUsageLimits(undefined, { ...policy, visitorTokens: { points: 200, duration: 3600 } })

    await spend(limits, 'student', 3)

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({
      kind: 'quota_exhausted',
      scope: 'visitor',
    })
  })

  it('GIVEN a visitor with budget left, WHEN it asks several questions, THEN every request still counts against its rate limit', async () => {
    const limits = createUsageLimits(undefined, policy)

    await asking(limits, 'student', 3)

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'rate_limited' })
  })

  it('GIVEN a metered model, WHEN it streams text, THEN the deltas pass through untouched', async () => {
    const limits = createUsageLimits(undefined, policy)
    const { port } = fakeModel([textStep('Hola', ' mundo')])
    const deltas: string[] = []

    const reservation = await admitted(limits, 'student')

    for await (const chunk of reservation.meter(port).stream(request)) {
      if (chunk.type === 'text') deltas.push(chunk.text)
    }

    expect(deltas).toEqual(['Hola', ' mundo'])
  })

  it('GIVEN a Redis that is down, WHEN visitors are admitted, THEN the in-memory limiter keeps enforcing the limits', async () => {
    const redis = new Redis({ lazyConnect: true, enableOfflineQueue: false, maxRetriesPerRequest: 1 })
    const limits = createUsageLimits(redis, policy)

    await asking(limits, 'eager', 3)

    expect(await limits.admit('eager', 'question', 0)).toMatchObject({ kind: 'rate_limited' })
    expect(await limits.admit('someone-else', 'question', 0)).toMatchObject({ kind: 'admitted' })

    redis.disconnect()
  })

  it('GIVEN a visitor that spent its budget, WHEN it asks a new question, THEN it is refused, but a continuation still gets its grace', async () => {
    const limits = createUsageLimits(undefined, policy)

    await spend(limits, 'student', 2)

    expect(await limits.admit('student', 'question', 0)).toMatchObject({ kind: 'quota_exhausted', scope: 'visitor' })
    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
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

    expect(await limits.admit('three', 'question', 0)).toMatchObject({ kind: 'quota_exhausted', scope: 'global' })
  })

  it('GIVEN the default policy, WHEN created, THEN a fresh visitor has the documented token allowance', async () => {
    const quota = await createUsageLimits(undefined, TUTOR_USAGE_POLICY).quota('fresh')

    expect(quota).toEqual({ limit: TUTOR_USAGE_POLICY.visitorTokens.points, used: 0, resetsAt: null })
  })
})

describe('token reservations', () => {
  it('GIVEN a reservation, WHEN a visitor is admitted, THEN its estimated cost counts against the budget at once', async () => {
    const limits = createUsageLimits(undefined, policy)

    await admitted(limits, 'student', 150)

    expect(await limits.quota('student')).toMatchObject({ used: 150 })
  })

  it('GIVEN concurrent requests that each reserve their estimate, WHEN they arrive together, THEN the budget stops them before any reply', async () => {
    const limits = createUsageLimits(undefined, { ...policy, requests: { points: 50, duration: 60 } })

    const verdicts = await Promise.all(Array.from({ length: 10 }, () => limits.admit('student', 'question', 150)))

    expect(verdicts.filter(verdict => verdict.kind === 'admitted')).toHaveLength(1)
    expect(verdicts.filter(verdict => verdict.kind === 'quota_exhausted')).toHaveLength(9)
  })

  it('GIVEN a refused request, WHEN it was reserved, THEN its reservation is returned to the budget', async () => {
    const limits = createUsageLimits(undefined, policy)

    await admitted(limits, 'student', 150)
    await limits.admit('student', 'question', 500)

    expect(await limits.quota('student')).toMatchObject({ used: 150 })
  })

  it('GIVEN a reservation larger than the real cost, WHEN it settles, THEN only the real tokens stay charged', async () => {
    const limits = createUsageLimits(undefined, policy)
    const { port } = fakeModel([textStep('Hola')])
    const reservation = await admitted(limits, 'student', 150)

    await collectReply(reservation.meter(port).stream(request))
    await reservation.settle()
    await reservation.settle()

    expect(await limits.quota('student')).toMatchObject({ used: SPENT_PER_CALL })
  })

  it('GIVEN a reservation smaller than the real cost, WHEN the model replies, THEN the difference is charged on top', async () => {
    const limits = createUsageLimits(undefined, policy)
    const { port } = fakeModel([textStep('Hola')])
    const reservation = await admitted(limits, 'student', 50)

    await collectReply(reservation.meter(port).stream(request))
    await reservation.settle()

    expect(await limits.quota('student')).toMatchObject({ used: SPENT_PER_CALL })
  })

  it('GIVEN a failed turn, WHEN its reservation settles, THEN the visitor is charged nothing', async () => {
    const limits = createUsageLimits(undefined, policy)
    const reservation = await admitted(limits, 'student', 150)

    await reservation.settle()

    expect(await limits.quota('student')).toMatchObject({ used: 0 })
  })
})

describe('realistic turn reservation', () => {
  const turn: TurnRequest = {
    messages: [{ role: 'user', content: [{ type: 'text', text: '¿Por qué cae la manzana?' }] }],
    context: { page: 'gravity', visibleChapterId: 'chapter-1', labs: [] },
    profile: { mastery: {}, misconceptions: {} },
    locale: 'es',
  }

  const reservation = reservationFor(turnCallBounds(turn))

  it('GIVEN a normal question, WHEN a fresh visitor asks, THEN it is admitted well inside the budget', async () => {
    const limits = createUsageLimits(undefined, TUTOR_USAGE_POLICY)

    expect(reservation).toBeGreaterThan(20_000)
    expect(reservation).toBeLessThan(TUTOR_USAGE_POLICY.visitorTokens.points / 4)
    expect(await limits.admit('fresh', 'question', reservation)).toMatchObject({ kind: 'admitted' })
  })

  it('GIVEN a burst of parallel turns, WHEN they arrive together, THEN at most budget over reservation are admitted', async () => {
    const limits = createUsageLimits(undefined, {
      ...TUTOR_USAGE_POLICY,
      requests: { points: 1000, duration: 60 },
    })

    const verdicts = await Promise.all(
      Array.from({ length: 60 }, () => limits.admit('attacker', 'question', reservation)),
    )

    const admittedCount = verdicts.filter(verdict => verdict.kind === 'admitted').length

    expect(admittedCount).toBe(Math.floor(TUTOR_USAGE_POLICY.visitorTokens.points / reservation))
    expect(admittedCount).toBeLessThanOrEqual(12)
  })

  it('GIVEN a visitor close to its limit, WHEN it asks, THEN it is refused early with the time left in its window', async () => {
    const limits = createUsageLimits(undefined, TUTOR_USAGE_POLICY)

    await admitted(limits, 'student', TUTOR_USAGE_POLICY.visitorTokens.points - 100)
    vi.advanceTimersByTime(30 * 60 * 1000)

    expect(await limits.admit('student', 'question', reservation)).toEqual({
      kind: 'quota_exhausted',
      scope: 'visitor',
      retryAfterSeconds: 90 * 60,
    })
  })

  it('GIVEN a turn that used far less than its reservation, WHEN it settles, THEN the unspent part is refunded', async () => {
    const limits = createUsageLimits(undefined, TUTOR_USAGE_POLICY)
    const { port } = fakeModel([textStep('Hola')])
    const held = await admitted(limits, 'student', reservation)

    await collectReply(held.meter(port).stream(request))
    await held.settle()

    expect(await used(limits, 'student')).toBe(SPENT_PER_CALL)
  })
})

async function exhaust(limits: Limits, visitor: string) {
  await spend(limits, visitor, 2)
}

describe('one-time continuation grace', () => {
  const roomy = {
    ...policy,
    requests: { points: 1000, duration: 60 },
    visitorDailyTokens: { points: 100_000, duration: 86_400 },
    globalTokens: { points: 100_000, duration: 86_400 },
  }

  it('GIVEN a visitor over its allowance, WHEN it continues a tool round, THEN the first is admitted and the second is refused', async () => {
    const limits = createUsageLimits(undefined, roomy)

    await exhaust(limits, 'student')

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({
      kind: 'quota_exhausted',
      scope: 'visitor',
    })
  })

  it('GIVEN a used grace, WHEN the token window ends, THEN the grace is available again', async () => {
    const limits = createUsageLimits(undefined, roomy)

    await exhaust(limits, 'student')
    await limits.admit('student', 'continuation', 0)
    vi.advanceTimersByTime(3600 * 1000 + 1)
    await exhaust(limits, 'student')

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
  })

  it('GIVEN a visitor with budget left, WHEN it asks and continues, THEN the grace is never consumed', async () => {
    const limits = createUsageLimits(undefined, roomy)

    await limits.admit('student', 'question', 0)
    await limits.admit('student', 'continuation', 0)
    await exhaust(limits, 'student')

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
  })

  it('GIVEN a visitor beyond even the grace, WHEN it continues, THEN it is refused and keeps the grace', async () => {
    const limits = createUsageLimits(undefined, roomy)

    await spend(limits, 'student', 3)

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'quota_exhausted' })
    vi.advanceTimersByTime(3600 * 1000 + 1)
    await exhaust(limits, 'student')

    expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
  })

  it('GIVEN a used grace, WHEN another visitor continues over its allowance, THEN it has its own grace', async () => {
    const limits = createUsageLimits(undefined, roomy)

    await exhaust(limits, 'one')
    await exhaust(limits, 'two')
    await limits.admit('one', 'continuation', 0)

    expect(await limits.admit('two', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
  })
})

const ample: UsagePolicy = {
  ...policy,
  requests: { points: 1000, duration: 60 },
  visitorTokens: { points: 10_000, duration: 3600 },
  visitorDailyTokens: { points: 100_000, duration: 86_400 },
  globalTokens: { points: 100_000, duration: 86_400 },
}

const BIG_REQUEST: ModelRequest = { ...request, messages: [{ role: 'user', content: 'x'.repeat(300) }] }

const BIG_REQUEST_FLOOR = Math.ceil(JSON.stringify([[], BIG_REQUEST.messages, []]).length / 3)

const ABANDONED = 1000

function stalled(): ModelPort {
  return {
    stream: ({ signal }) => ({
      [Symbol.asyncIterator]: () => ({
        next: () =>
          new Promise<IteratorResult<ModelChunk>>((_resolve, reject) => {
            if (signal.aborted) reject(new Error('aborted'))

            signal.addEventListener('abort', () => reject(new Error('aborted')))
          }),
      }),
    }),
  }
}

function failingWith(error: Error): ModelPort {
  return {
    stream: () => ({
      [Symbol.asyncIterator]: () => ({
        next: () => {
          throw error
        },
      }),
    }),
  }
}

async function used(limits: Limits, visitor: string) {
  return (await limits.quota(visitor))?.used
}

describe('minimum charge for model calls', () => {
  it('GIVEN a call aborted before any reply, WHEN the turn settles, THEN the input estimate stays charged', async () => {
    const limits = createUsageLimits(undefined, ample)
    const reservation = await admitted(limits, 'student', ABANDONED)
    const controller = new AbortController()
    const call = collectReply(reservation.meter(stalled()).stream({ ...BIG_REQUEST, signal: controller.signal }))

    controller.abort()

    await expect(call).rejects.toThrow('aborted')
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(BIG_REQUEST_FLOOR)
  })

  it('GIVEN a call that errors, WHEN the turn settles, THEN the input estimate stays charged', async () => {
    const limits = createUsageLimits(undefined, ample)
    const reservation = await admitted(limits, 'student', ABANDONED)

    await expect(collectReply(reservation.meter(failingWith(new Error('boom'))).stream(BIG_REQUEST))).rejects.toThrow(
      'boom',
    )
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(BIG_REQUEST_FLOOR)
  })

  it('GIVEN a call cut by a deadline, WHEN the turn settles, THEN the input estimate stays charged', async () => {
    const limits = createUsageLimits(undefined, ample)
    const reservation = await admitted(limits, 'student', ABANDONED)
    const timeout = new Error('deadline')

    timeout.name = 'TimeoutError'

    await expect(collectReply(reservation.meter(failingWith(timeout)).stream(BIG_REQUEST))).rejects.toThrow('deadline')
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(BIG_REQUEST_FLOOR)
  })

  it('GIVEN several aborted calls in one turn, WHEN the turn settles, THEN each one is charged its estimate', async () => {
    const limits = createUsageLimits(undefined, { ...ample, visitorTokens: { points: 1000, duration: 3600 } })
    const reservation = await admitted(limits, 'student', ABANDONED)
    const metered = reservation.meter(failingWith(new Error('boom')))

    await expect(collectReply(metered.stream(BIG_REQUEST))).rejects.toThrow('boom')
    await expect(collectReply(metered.stream(BIG_REQUEST))).rejects.toThrow('boom')
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(2 * BIG_REQUEST_FLOOR)
  })

  it('GIVEN calls larger than the reservation, WHEN they are aborted, THEN the excess is charged on top', async () => {
    const limits = createUsageLimits(undefined, ample)
    const reservation = await admitted(limits, 'student', 10)

    await expect(collectReply(reservation.meter(failingWith(new Error('boom'))).stream(BIG_REQUEST))).rejects.toThrow(
      'boom',
    )
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(BIG_REQUEST_FLOOR)
  })

  it('GIVEN a call that never reaches the model, WHEN the turn settles, THEN the whole reservation is returned', async () => {
    const limits = createUsageLimits(undefined, ample)
    const reservation = await admitted(limits, 'student', ABANDONED)

    await reservation.settle()

    expect(await used(limits, 'student')).toBe(0)
    expect((await createUsageLimits(undefined, ample).quota('student'))?.used).toBe(0)
  })

  it('GIVEN a reply cheaper than the estimate, WHEN the turn settles, THEN the difference is returned', async () => {
    const limits = createUsageLimits(undefined, ample)
    const { port } = fakeModel([textStep('Hola')])
    const reservation = await admitted(limits, 'student', ABANDONED)

    await collectReply(
      reservation.meter(port).stream({ ...BIG_REQUEST, messages: [{ role: 'user', content: 'x'.repeat(3000) }] }),
    )
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(SPENT_PER_CALL)
  })

  it('GIVEN a reply dearer than the estimate, WHEN the turn settles, THEN the real usage is charged', async () => {
    const limits = createUsageLimits(undefined, ample)
    const { port } = fakeModel([textStep('Hola')])
    const reservation = await admitted(limits, 'student', 10)

    await collectReply(reservation.meter(port).stream(request))
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(SPENT_PER_CALL)
  })
})

describe('refunds across window rollover', () => {
  const rollover = { ...ample, visitorTokens: { points: 1000, duration: 3600 } }

  it('GIVEN a reservation made in a window that ends, WHEN it settles afterwards, THEN no negative credit is left in the next window', async () => {
    const limits = createUsageLimits(undefined, rollover)
    const reservation = await admitted(limits, 'student', 500)

    vi.advanceTimersByTime(3600 * 1000 + 1)
    await reservation.settle()
    await admitted(limits, 'student', 100)

    expect(await used(limits, 'student')).toBe(100)
  })

  it('GIVEN a refused request in a window that has since ended, WHEN settled late, THEN the visitor bucket stays at zero', async () => {
    const limits = createUsageLimits(undefined, rollover)
    const reservation = await admitted(limits, 'student', 500)

    vi.advanceTimersByTime(3600 * 1000 + 1)
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(0)
    expect((await limits.quota('student'))?.used).toBeGreaterThanOrEqual(0)
  })

  it('GIVEN a global window that ends before a reservation settles, WHEN it settles, THEN the global bucket does not go negative', async () => {
    const shortGlobal = {
      ...ample,
      globalTokens: { points: 300, duration: 600 },
      visitorTokens: { points: 100_000, duration: 3600 },
    }

    const limits = createUsageLimits(undefined, shortGlobal)
    const reservation = await admitted(limits, 'student', 250)

    vi.advanceTimersByTime(600 * 1000 + 1)
    await reservation.settle()

    expect(await limits.admit('other', 'question', 300)).toMatchObject({ kind: 'admitted' })
    expect(await limits.admit('another', 'question', 300)).toMatchObject({ kind: 'quota_exhausted', scope: 'global' })
  })

  it('GIVEN a reservation inside its window, WHEN it settles, THEN the refund still applies', async () => {
    const limits = createUsageLimits(undefined, rollover)
    const reservation = await admitted(limits, 'student', 500)

    vi.advanceTimersByTime(60_000)
    await reservation.settle()

    expect(await used(limits, 'student')).toBe(0)
  })
})

describe('daily cap per visitor', () => {
  const capped = {
    ...policy,
    visitorTokens: { points: 1000, duration: 3600 },
    visitorDailyTokens: { points: 300, duration: 86_400 },
  }

  it('GIVEN a visitor that reached its daily cap, WHEN its short window ends, THEN it is still refused until the day ends', async () => {
    const limits = createUsageLimits(undefined, capped)

    await spend(limits, 'student', 3)
    vi.advanceTimersByTime(3600 * 1000 + 1)

    expect(await limits.admit('student', 'question', 0)).toMatchObject({ kind: 'quota_exhausted', scope: 'visitor' })

    vi.advanceTimersByTime(86_400 * 1000)

    expect(await limits.admit('student', 'question', 0)).toMatchObject({ kind: 'admitted' })
  })

  it('GIVEN a visitor close to its daily cap, WHEN its quota is read, THEN the tighter limit and reset are reported', async () => {
    const limits = createUsageLimits(undefined, capped)

    await spend(limits, 'student', 2)

    expect(await limits.quota('student')).toEqual({
      limit: 300,
      used: 2 * SPENT_PER_CALL,
      resetsAt: '2026-01-02T00:00:00.000Z',
    })
  })

  it('GIVEN the default policy, WHEN compared, THEN one visitor can spend only a small share of the global budget', () => {
    const { visitorDailyTokens, visitorTokens, globalTokens } = TUTOR_USAGE_POLICY

    expect(visitorDailyTokens.points / globalTokens.points).toBeLessThanOrEqual(0.05)
    expect(visitorTokens.points).toBeLessThanOrEqual(visitorDailyTokens.points)
  })
})

describe('UNLIMITED_USAGE', () => {
  it('GIVEN unlimited usage, WHEN a visitor asks, THEN it is always admitted, unmetered and has no quota', async () => {
    const { port } = fakeModel([])

    const admission = await UNLIMITED_USAGE.admit('anyone', 'question', 1_000_000)

    expect(admission).toMatchObject({ kind: 'admitted' })
    expect(admission.kind === 'admitted' && admission.reservation.meter(port)).toBe(port)
    await expect(admission.kind === 'admitted' && admission.reservation.settle()).resolves.toBeUndefined()
    expect(await UNLIMITED_USAGE.quota('anyone')).toBeNull()
  })
})
