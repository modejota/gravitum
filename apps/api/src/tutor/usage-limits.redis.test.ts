import { randomUUID } from 'node:crypto'
import { connect as connectTo, createServer, type AddressInfo, type Server } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'

import { collectReply, type ModelPort, type ModelRequest } from '@gravitum/ai'
import { FAKE_USAGE, fakeModel, textStep } from '@gravitum/ai/testing'
import { env } from '@gravitum/env/api'
import { Redis, type RedisOptions } from 'ioredis'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createRedisClient, REDIS_COMMAND_TIMEOUT_MS } from '#/tutor/redis-client.ts'
import { createUsageLimits, type UsagePolicy } from '#/tutor/usage-limits.ts'
import { createUsageRepository, type UsageWindows } from '#/tutor/usage-repository.ts'

const REDIS_URL = env.TEST_REDIS_URL

const request: ModelRequest = {
  purpose: 'turn',
  system: [],
  messages: [],
  tools: [],
  maxTokens: 10,
  signal: new AbortController().signal,
}

const BIG_REQUEST: ModelRequest = { ...request, messages: [{ role: 'user', content: 'x'.repeat(300) }] }

const BIG_REQUEST_FLOOR = Math.ceil(JSON.stringify([[], BIG_REQUEST.messages, []]).length / 3)

const SPENT_PER_CALL = FAKE_USAGE.inputTokens + FAKE_USAGE.outputTokens

const WINDOW_SECONDS = 1

const AFTER_WINDOW_MS = WINDOW_SECONDS * 1000 + 200

const policy: UsagePolicy = {
  requests: { points: 1000, duration: 60 },
  visitorTokens: { points: 200, duration: 60 },
  visitorDailyTokens: { points: 100_000, duration: 60 },
  globalTokens: { points: 100_000, duration: 60 },
  continuationGrace: 0.5,
}

const shortWindow: UsagePolicy = { ...policy, visitorTokens: { points: 200, duration: WINDOW_SECONDS } }

type Limits = ReturnType<typeof createUsageLimits>

type Backend = {
  readonly limits: (limitPolicy: UsagePolicy) => Promise<Limits>
  readonly windows: (windows: UsageWindows) => Promise<ReturnType<typeof createUsageRepository>>
}

let keyPrefix = ''

const clients: Redis[] = []

async function connect(options: RedisOptions = {}) {
  if (!REDIS_URL) throw new Error('TEST_REDIS_URL is not set')

  const client = createRedisClient(REDIS_URL, { keyPrefix, lazyConnect: true, ...options })

  clients.push(client)
  await client.connect()

  return client
}

async function purgeKeys() {
  if (!REDIS_URL) return

  const admin = new Redis(REDIS_URL)
  const stream = admin.scanStream({ match: `${keyPrefix}*` })

  for await (const keys of stream) {
    if (Array.isArray(keys) && keys.length > 0) await admin.unlink(...keys.map(String))
  }

  admin.disconnect()
}

beforeEach(() => {
  keyPrefix = `test:${randomUUID()}:`
})

afterEach(async () => {
  await purgeKeys()

  for (const client of clients.splice(0)) client.disconnect()
})

const memory: Backend = {
  limits: limitPolicy => Promise.resolve(createUsageLimits(undefined, limitPolicy)),
  windows: windows => Promise.resolve(createUsageRepository(undefined, windows)),
}

const redis: Backend = {
  limits: async limitPolicy => createUsageLimits(await connect(), limitPolicy),
  windows: async windows => createUsageRepository(await connect(), windows),
}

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

async function used(limits: Limits, visitor: string) {
  return (await limits.quota(visitor))?.used
}

function failing(): ModelPort {
  return {
    stream: () => ({
      [Symbol.asyncIterator]: () => ({
        next: () => {
          throw new Error('boom')
        },
      }),
    }),
  }
}

function defineContract(backend: Backend) {
  {
    it('GIVEN a reservation, WHEN the turn is metered and settled, THEN only the real tokens stay charged', async () => {
      const limits = await backend.limits(policy)
      const { port } = fakeModel([textStep('Hola')])
      const reservation = await admitted(limits, 'student', 150)

      expect(await used(limits, 'student')).toBe(150)

      await collectReply(reservation.meter(port).stream(request))
      await reservation.settle()
      await reservation.settle()

      expect(await used(limits, 'student')).toBe(SPENT_PER_CALL)
    })

    it('GIVEN a reply dearer than the reservation, WHEN it is metered, THEN the excess is charged on top', async () => {
      const limits = await backend.limits(policy)
      const { port } = fakeModel([textStep('Hola')])
      const reservation = await admitted(limits, 'student', 50)

      await collectReply(reservation.meter(port).stream(request))
      await reservation.settle()

      expect(await used(limits, 'student')).toBe(SPENT_PER_CALL)
    })

    it('GIVEN a call that fails before any reply, WHEN the turn settles, THEN the input estimate stays charged', async () => {
      const limits = await backend.limits(policy)
      const reservation = await admitted(limits, 'student', 150)

      await expect(collectReply(reservation.meter(failing()).stream(BIG_REQUEST))).rejects.toThrow('boom')
      await reservation.settle()

      expect(await used(limits, 'student')).toBe(BIG_REQUEST_FLOOR)
    })

    it('GIVEN a refused request, WHEN it had reserved tokens, THEN they return to the budget', async () => {
      const limits = await backend.limits(policy)

      await admitted(limits, 'student', 150)

      expect(await limits.admit('student', 'question', 500)).toMatchObject({ kind: 'quota_exhausted' })
      expect(await used(limits, 'student')).toBe(150)
    })

    it('GIVEN a reservation made in a window that then ends, WHEN it settles, THEN no credit leaks into the next window', async () => {
      const limits = await backend.limits(shortWindow)
      const reservation = await admitted(limits, 'student', 150)

      await sleep(AFTER_WINDOW_MS)
      await reservation.settle()

      expect(await limits.admit('student', 'question', 200)).toMatchObject({ kind: 'admitted' })
      expect(await limits.admit('student', 'question', 1)).toMatchObject({ kind: 'quota_exhausted' })
    })

    it('GIVEN a refund that reaches the store after the window expired, WHEN it is applied, THEN the next window starts at zero', async () => {
      const windows = { ...policy, visitorTokens: { points: 200, duration: WINDOW_SECONDS } }
      const repository = await backend.windows(windows)
      const reserved = await repository.reserveTokens('student', 100)

      await sleep(AFTER_WINDOW_MS)
      await repository.refundTokens('student', 100, {
        ...reserved,
        visitor: { ...reserved.visitor, resetsAt: Date.now() + 60_000 },
      })

      const next = await repository.reserveTokens('student', 0)

      expect(next.visitor.consumedPoints).toBe(0)
    })

    it('GIVEN a visitor over its daily cap, WHEN it asks, THEN it is refused although its window has room', async () => {
      const limits = await backend.limits({
        ...policy,
        visitorTokens: { points: 10_000, duration: 60 },
        visitorDailyTokens: { points: 200, duration: 60 },
      })

      await spend(limits, 'student', 2)

      const refusal = await limits.admit('student', 'question', 0)

      expect(refusal).toMatchObject({ kind: 'quota_exhausted', scope: 'visitor' })
      expect(refusal.kind === 'quota_exhausted' && refusal.retryAfterSeconds).toBeGreaterThan(30)
    })

    it('GIVEN a visitor over its allowance, WHEN it continues a tool round, THEN the grace is given once and then refused', async () => {
      const limits = await backend.limits(policy)

      await spend(limits, 'student', 2)

      expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
      expect(await limits.admit('student', 'continuation', 0)).toMatchObject({ kind: 'quota_exhausted' })
    })

    it('GIVEN many simultaneous continuations over the allowance, WHEN they race for the grace, THEN exactly one wins', async () => {
      const limits = await backend.limits(policy)

      await spend(limits, 'student', 2)

      const verdicts = await Promise.all(Array.from({ length: 20 }, () => limits.admit('student', 'continuation', 0)))

      expect(verdicts.filter(verdict => verdict.kind === 'admitted')).toHaveLength(1)
      expect(verdicts.filter(verdict => verdict.kind === 'quota_exhausted')).toHaveLength(19)
    })

    it('GIVEN a budget that fits four reservations, WHEN twenty arrive at once, THEN exactly four are admitted and the rest give theirs back', async () => {
      const limits = await backend.limits(policy)

      const verdicts = await Promise.all(Array.from({ length: 20 }, () => limits.admit('student', 'question', 50)))

      expect(verdicts.filter(verdict => verdict.kind === 'admitted')).toHaveLength(4)
      expect(await used(limits, 'student')).toBe(200)
    })

    it('GIVEN a request limit, WHEN a visitor exceeds it, THEN it is told to wait and others are not affected', async () => {
      const limits = await backend.limits({ ...policy, requests: { points: 3, duration: 60 } })

      await inOrder(3, () => limits.admit('eager', 'question', 0))

      expect(await limits.admit('eager', 'question', 0)).toMatchObject({ kind: 'rate_limited' })
      expect(await limits.admit('calm', 'question', 0)).toMatchObject({ kind: 'admitted' })
    })
  }
}

describe('usage limits against memory', () => {
  defineContract(memory)
})

describe.skipIf(!REDIS_URL)('usage limits against Redis', () => {
  defineContract(redis)
})

describe.skipIf(!REDIS_URL)('usage limits shared through Redis', () => {
  it('GIVEN two API instances on one Redis, WHEN one spends the budget, THEN the other sees it', async () => {
    const first = await redis.limits(policy)
    const second = await redis.limits(policy)

    await admitted(first, 'student', 150)

    expect(await used(second, 'student')).toBe(150)
    expect(await second.admit('student', 'question', 150)).toMatchObject({ kind: 'quota_exhausted' })
  })

  it('GIVEN two API instances, WHEN one claims the continuation grace, THEN the other cannot claim it again', async () => {
    const first = await redis.limits(policy)
    const second = await redis.limits(policy)

    await spend(first, 'student', 2)

    expect(await first.admit('student', 'continuation', 0)).toMatchObject({ kind: 'admitted' })
    expect(await second.admit('student', 'continuation', 0)).toMatchObject({ kind: 'quota_exhausted' })
  })

  it('GIVEN two API instances racing for one budget, WHEN forty reservations arrive, THEN exactly four are admitted overall', async () => {
    const first = await redis.limits(policy)
    const second = await redis.limits(policy)

    const verdicts = await Promise.all(
      Array.from({ length: 40 }, (_unused, index) =>
        (index % 2 === 0 ? first : second).admit('student', 'question', 50),
      ),
    )

    expect(verdicts.filter(verdict => verdict.kind === 'admitted')).toHaveLength(4)
  })

  it('GIVEN counters in Redis, WHEN a window ends, THEN the server drops the keys and none is left negative', async () => {
    const client = await connect()
    const limits = createUsageLimits(client, shortWindow)
    const reservation = await admitted(limits, 'student', 150)
    const raw = new Redis(REDIS_URL ?? '')

    clients.push(raw)

    const key = `${keyPrefix}tutor:visitor-tokens:student`

    expect(await raw.get(key)).toBe('150')
    expect(await raw.pttl(key)).toBeLessThanOrEqual(WINDOW_SECONDS * 1000)

    await sleep(AFTER_WINDOW_MS)
    await reservation.settle()

    expect(await raw.get(key)).toBeNull()
  })
})

async function killConnection(client: Redis) {
  const id = await client.client('ID')
  const admin = new Redis(REDIS_URL ?? '')

  clients.push(admin)
  await admin.client('KILL', 'ID', String(id))

  await vi.waitFor(() => expect(client.status).toBe('end'))
}

async function stoppable() {
  const client = await connect({ retryStrategy: () => null })

  return { client, limits: createUsageLimits(client, policy) }
}

describe.skipIf(!REDIS_URL)('usage limits when Redis goes away', () => {
  it('GIVEN a Redis connection killed mid-test, WHEN visitors are admitted, THEN the local limiter enforces the budget without throwing', async () => {
    const { client, limits } = await stoppable()

    await killConnection(client)

    expect(await limits.admit('student', 'question', 150)).toMatchObject({ kind: 'admitted' })
    expect(await limits.admit('student', 'question', 150)).toMatchObject({ kind: 'quota_exhausted' })
    expect(await limits.admit('other', 'question', 150)).toMatchObject({ kind: 'admitted' })
    expect(await used(limits, 'student')).toBe(150)
  })

  it('GIVEN a reservation made on Redis, WHEN the connection dies before it settles, THEN the refund neither throws nor grants credit', async () => {
    const { client, limits } = await stoppable()
    const reservation = await admitted(limits, 'student', 150)

    await killConnection(client)
    await reservation.settle()

    expect(await limits.admit('student', 'question', 200)).toMatchObject({ kind: 'admitted' })
    expect(await limits.admit('student', 'question', 1)).toMatchObject({ kind: 'quota_exhausted' })
  })

  it('GIVEN a reservation made during an outage, WHEN Redis returns and it settles, THEN Redis keeps no negative counter', async () => {
    const { client, limits } = await stoppable()

    await killConnection(client)

    const reservation = await admitted(limits, 'student', 150)

    await client.connect()
    await reservation.settle()

    expect(await limits.admit('student', 'question', 200)).toMatchObject({ kind: 'admitted' })
    expect(await limits.admit('student', 'question', 1)).toMatchObject({ kind: 'quota_exhausted' })
  })

  it('GIVEN a reservation made during an outage, WHEN Redis returns and it settles, THEN other visitors keep their usage', async () => {
    const { client, limits } = await stoppable()

    await admitted(limits, 'neighbour', 100)
    await killConnection(client)

    const reservation = await admitted(limits, 'neighbour', 50)

    await client.connect()
    await reservation.settle()

    expect(await used(limits, 'neighbour')).toBe(100)
  })

  it('GIVEN a Redis that comes back, WHEN visitors are admitted again, THEN the shared counters are used again', async () => {
    const { client, limits } = await stoppable()

    await killConnection(client)
    await client.connect()
    await admitted(limits, 'student', 150)

    const second = await redis.limits(policy)

    expect(await used(second, 'student')).toBe(150)
  })

  it('GIVEN a connection that never opened, WHEN the tutor reads the quota, THEN it answers instead of throwing', async () => {
    const { client, limits } = await stoppable()

    await killConnection(client)

    expect(await limits.quota('student')).toMatchObject({ limit: 200, used: 0 })
  })
})

function isAddressInfo(address: ReturnType<Server['address']>): address is AddressInfo {
  return typeof address === 'object' && address !== null
}

describe.skipIf(!REDIS_URL)('usage limits when Redis hangs', () => {
  const proxies: Server[] = []

  afterEach(() => {
    for (const proxy of proxies.splice(0)) proxy.close()
  })

  async function stallableProxy() {
    const target = new URL(REDIS_URL ?? '')
    const state = { stalled: false }

    const proxy = createServer(inbound => {
      const outbound = connectTo(Number(target.port), target.hostname)

      inbound.on('data', chunk => {
        if (!state.stalled) outbound.write(chunk)
      })
      outbound.on('data', chunk => {
        if (!state.stalled) inbound.write(chunk)
      })
      inbound.on('error', () => outbound.destroy())
      outbound.on('error', () => inbound.destroy())
      inbound.on('close', () => outbound.destroy())
    })

    proxies.push(proxy)
    await new Promise<void>(resolve => proxy.listen(0, '127.0.0.1', resolve))

    const address = proxy.address()

    if (!isAddressInfo(address)) throw new Error('The proxy has no port')

    return { state, url: `redis://127.0.0.1:${address.port}` }
  }

  it('GIVEN a Redis that stops answering mid-test, WHEN a visitor is admitted, THEN the local limiter answers within the command timeout', async () => {
    const { state, url } = await stallableProxy()
    const client = createRedisClient(url, { keyPrefix, lazyConnect: true })

    clients.push(client)
    client.on('error', () => undefined)
    await client.connect()

    const limits = createUsageLimits(client, policy)

    await admitted(limits, 'student', 50)

    state.stalled = true

    const startedAt = Date.now()

    expect(await limits.admit('student', 'question', 150)).toMatchObject({ kind: 'admitted' })
    expect(await limits.admit('student', 'question', 150)).toMatchObject({ kind: 'quota_exhausted' })
    expect(Date.now() - startedAt).toBeLessThan(REDIS_COMMAND_TIMEOUT_MS * 20)
  })
})
