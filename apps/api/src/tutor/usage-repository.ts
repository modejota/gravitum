import type { Redis } from 'ioredis'
import {
  RateLimiterMemory,
  RateLimiterRedis,
  RateLimiterRes,
  type IRateLimiterOptions,
  type RateLimiterAbstract,
} from 'rate-limiter-flexible'

export type RateWindow = Required<Pick<IRateLimiterOptions, 'points' | 'duration'>>

export type UsageWindows = {
  readonly requests: RateWindow
  readonly visitorTokens: RateWindow
  readonly visitorDailyTokens: RateWindow
  readonly globalTokens: RateWindow
}

export type BucketReading = {
  readonly consumedPoints: number
  readonly msBeforeNext: number
  readonly resetsAt: number
  readonly local: boolean
}

export type TokenBuckets = {
  readonly visitor: BucketReading
  readonly visitorDaily: BucketReading
  readonly global: BucketReading
}

export type VisitorReadings = {
  readonly visitor: BucketReading | null
  readonly visitorDaily: BucketReading | null
}

export type UsageRepository = {
  consumeRequest(
    visitor: string,
  ): Promise<{ readonly allowed: true } | { readonly allowed: false; readonly msBeforeNext: number }>
  readVisitorTokens(visitor: string): Promise<VisitorReadings>
  recordTokens(visitor: string, tokens: number): Promise<void>
  reserveTokens(visitor: string, tokens: number): Promise<TokenBuckets>
  refundTokens(visitor: string, tokens: number, reserved: TokenBuckets): Promise<void>
  claimGrace(visitor: string): Promise<boolean>
}

const GLOBAL_KEY = 'all-visitors'

const REFUND_ONLY_EXISTING_LUA = `local points = tonumber(ARGV[1]) \
if points < 0 then \
  if redis.call('exists', KEYS[1]) == 0 then return {0, 0} end \
  local consumed = redis.call('incrby', KEYS[1], points) \
  if consumed < 0 then \
    redis.call('set', KEYS[1], 0, 'KEEPTTL') \
    consumed = 0 \
  end \
  return {consumed, redis.call('pttl', KEYS[1])} \
end \
redis.call('set', KEYS[1], 0, 'EX', ARGV[2], 'NX') \
local consumed = redis.call('incrby', KEYS[1], points) \
local ttl = redis.call('pttl', KEYS[1]) \
if ttl == -1 then \
  redis.call('expire', KEYS[1], ARGV[2]) \
  ttl = 1000 * ARGV[2] \
end \
return {consumed, ttl}`

type Limiter = { readonly shared: RateLimiterRedis | undefined; readonly local: RateLimiterMemory }

function createLimiter(redis: Redis | undefined, keyPrefix: string, window: RateWindow): Limiter {
  const options = { keyPrefix: `tutor:${keyPrefix}`, ...window }

  return {
    local: new RateLimiterMemory(options),
    shared:
      redis &&
      new RateLimiterRedis({ ...options, storeClient: redis, customIncrTtlLuaScript: REFUND_ONLY_EXISTING_LUA }),
  }
}

async function sharedOrLocal<Result>(limiter: Limiter, operation: (store: RateLimiterAbstract) => Promise<Result>) {
  if (!limiter.shared) return { result: await operation(limiter.local), local: true }

  try {
    return { result: await operation(limiter.shared), local: false }
  } catch (failure) {
    if (failure instanceof RateLimiterRes) throw failure

    return { result: await operation(limiter.local), local: true }
  }
}

function readingOf(result: RateLimiterRes, local: boolean): BucketReading {
  return {
    consumedPoints: result.consumedPoints,
    msBeforeNext: result.msBeforeNext,
    resetsAt: Date.now() + result.msBeforeNext,
    local,
  }
}

async function penalize(limiter: Limiter, key: string, tokens: number) {
  const { result, local } = await sharedOrLocal(limiter, store => store.penalty(key, tokens))

  return readingOf(result, local)
}

async function refund(limiter: Limiter, key: string, tokens: number, bucket: BucketReading) {
  if (Date.now() >= bucket.resetsAt) return

  if (!bucket.local) {
    await limiter.shared?.reward(key, tokens).catch(() => undefined)

    return
  }

  const current = await limiter.local.get(key)

  if (current) await limiter.local.reward(key, Math.min(tokens, current.consumedPoints))
}

async function read(limiter: Limiter, key: string) {
  const { result, local } = await sharedOrLocal(limiter, store => store.get(key))

  return result && readingOf(result, local)
}

async function attempt(limiter: Limiter, key: string) {
  try {
    await sharedOrLocal(limiter, store => store.consume(key))

    return true
  } catch (rejection) {
    if (rejection instanceof RateLimiterRes) return { msBeforeNext: rejection.msBeforeNext }

    throw rejection
  }
}

export function createUsageRepository(redis: Redis | undefined, windows: UsageWindows): UsageRepository {
  const requests = createLimiter(redis, 'requests', windows.requests)
  const visitorTokens = createLimiter(redis, 'visitor-tokens', windows.visitorTokens)
  const visitorDailyTokens = createLimiter(redis, 'visitor-daily-tokens', windows.visitorDailyTokens)
  const globalTokens = createLimiter(redis, 'global-tokens', windows.globalTokens)
  const grace = createLimiter(redis, 'continuation-grace', { points: 1, duration: windows.visitorTokens.duration })

  return {
    async consumeRequest(visitor) {
      const verdict = await attempt(requests, visitor)

      return verdict === true ? { allowed: true } : { allowed: false, msBeforeNext: verdict.msBeforeNext }
    },

    async readVisitorTokens(visitor) {
      const [visitorReading, dailyReading] = await Promise.all([
        read(visitorTokens, visitor),
        read(visitorDailyTokens, visitor),
      ])

      return { visitor: visitorReading, visitorDaily: dailyReading }
    },

    async recordTokens(visitor, tokens) {
      await Promise.all([
        penalize(visitorTokens, visitor, tokens),
        penalize(visitorDailyTokens, visitor, tokens),
        penalize(globalTokens, GLOBAL_KEY, tokens),
      ])
    },

    async reserveTokens(visitor, tokens) {
      const [forVisitor, forDay, forAll] = await Promise.all([
        penalize(visitorTokens, visitor, tokens),
        penalize(visitorDailyTokens, visitor, tokens),
        penalize(globalTokens, GLOBAL_KEY, tokens),
      ])

      return { visitor: forVisitor, visitorDaily: forDay, global: forAll }
    },

    async refundTokens(visitor, tokens, reserved) {
      await Promise.all([
        refund(visitorTokens, visitor, tokens, reserved.visitor),
        refund(visitorDailyTokens, visitor, tokens, reserved.visitorDaily),
        refund(globalTokens, GLOBAL_KEY, tokens, reserved.global),
      ])
    },

    async claimGrace(visitor) {
      return (await attempt(grace, visitor)) === true
    },
  }
}
