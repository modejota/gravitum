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
  readonly globalTokens: RateWindow
}

export type BucketReading = {
  readonly consumedPoints: number
  readonly msBeforeNext: number
}

export type UsageRepository = {
  consumeRequest(
    visitor: string,
  ): Promise<{ readonly allowed: true } | { readonly allowed: false; readonly msBeforeNext: number }>
  readVisitorTokens(visitor: string): Promise<BucketReading | null>
  readGlobalTokens(): Promise<BucketReading | null>
  recordTokens(visitor: string, tokens: number): Promise<void>
}

const GLOBAL_KEY = 'all-visitors'

function createLimiter(redis: Redis | undefined, keyPrefix: string, window: RateWindow): RateLimiterAbstract {
  const options = { keyPrefix: `tutor:${keyPrefix}`, ...window }

  if (!redis) return new RateLimiterMemory(options)

  return new RateLimiterRedis({ ...options, storeClient: redis, insuranceLimiter: new RateLimiterMemory(options) })
}

export function createUsageRepository(redis: Redis | undefined, windows: UsageWindows): UsageRepository {
  const requests = createLimiter(redis, 'requests', windows.requests)
  const visitorTokens = createLimiter(redis, 'visitor-tokens', windows.visitorTokens)
  const globalTokens = createLimiter(redis, 'global-tokens', windows.globalTokens)

  return {
    async consumeRequest(visitor) {
      try {
        await requests.consume(visitor)

        return { allowed: true }
      } catch (rejection) {
        if (rejection instanceof RateLimiterRes) {
          return { allowed: false, msBeforeNext: rejection.msBeforeNext }
        }

        throw rejection
      }
    },

    readVisitorTokens(visitor) {
      return visitorTokens.get(visitor)
    },

    readGlobalTokens() {
      return globalTokens.get(GLOBAL_KEY)
    },

    async recordTokens(visitor, tokens) {
      await Promise.all([visitorTokens.penalty(visitor, tokens), globalTokens.penalty(GLOBAL_KEY, tokens)])
    },
  }
}
