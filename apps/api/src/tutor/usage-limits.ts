import type { ModelPort } from '@gravitum/ai'
import type { TutorQuota } from '@gravitum/contracts/tutor'
import type { Redis } from 'ioredis'
import {
  RateLimiterMemory,
  RateLimiterRedis,
  RateLimiterRes,
  type IRateLimiterOptions,
  type RateLimiterAbstract,
} from 'rate-limiter-flexible'

type Window = Required<Pick<IRateLimiterOptions, 'points' | 'duration'>>

export type UsagePolicy = {
  readonly requests: Window
  readonly visitorTokens: Window
  readonly globalTokens: Window
  readonly continuationGrace: number
}

export const TUTOR_USAGE_POLICY: UsagePolicy = {
  requests: { points: 80, duration: 60 },
  visitorTokens: { points: 1_000_000, duration: 2 * 60 * 60 },
  globalTokens: { points: 12_000_000, duration: 24 * 60 * 60 },
  continuationGrace: 0.2,
}

export type Admission =
  | { readonly kind: 'admitted' }
  | { readonly kind: 'rate_limited'; readonly retryAfterSeconds: number }
  | { readonly kind: 'quota_exhausted'; readonly scope: 'visitor' | 'global'; readonly retryAfterSeconds: number }

export type Turn = 'question' | 'continuation'

export type UsageLimits = {
  admit(visitor: string, turn: Turn): Promise<Admission>
  meter(model: ModelPort, visitor: string): ModelPort
  quota(visitor: string): Promise<TutorQuota | null>
}

export const UNLIMITED_USAGE: UsageLimits = {
  admit: () => Promise.resolve({ kind: 'admitted' }),
  meter: model => model,
  quota: () => Promise.resolve(null),
}

const GLOBAL_KEY = 'all-visitors'

function limiter(redis: Redis | undefined, keyPrefix: string, window: Window): RateLimiterAbstract {
  const options = { keyPrefix: `tutor:${keyPrefix}`, ...window }

  if (!redis) return new RateLimiterMemory(options)

  return new RateLimiterRedis({ ...options, storeClient: redis, insuranceLimiter: new RateLimiterMemory(options) })
}

function secondsUntil(window: RateLimiterRes) {
  return Math.max(1, Math.ceil(window.msBeforeNext / 1000))
}

export function createUsageLimits(redis: Redis | undefined, policy = TUTOR_USAGE_POLICY): UsageLimits {
  const requests = limiter(redis, 'requests', policy.requests)
  const visitorTokens = limiter(redis, 'visitor-tokens', policy.visitorTokens)
  const globalTokens = limiter(redis, 'global-tokens', policy.globalTokens)

  async function spend(visitor: string, tokens: number) {
    await Promise.all([visitorTokens.penalty(visitor, tokens), globalTokens.penalty(GLOBAL_KEY, tokens)])
  }

  return {
    async admit(visitor, turn) {
      try {
        await requests.consume(visitor)
      } catch (rejection) {
        if (rejection instanceof RateLimiterRes) {
          return { kind: 'rate_limited', retryAfterSeconds: secondsUntil(rejection) }
        }

        throw rejection
      }

      const [spentByVisitor, spentByAll] = await Promise.all([visitorTokens.get(visitor), globalTokens.get(GLOBAL_KEY)])
      const allowance = turn === 'continuation' ? 1 + policy.continuationGrace : 1

      if (spentByVisitor && spentByVisitor.consumedPoints >= policy.visitorTokens.points * allowance) {
        return { kind: 'quota_exhausted', scope: 'visitor', retryAfterSeconds: secondsUntil(spentByVisitor) }
      }

      if (spentByAll && spentByAll.consumedPoints >= policy.globalTokens.points * allowance) {
        return { kind: 'quota_exhausted', scope: 'global', retryAfterSeconds: secondsUntil(spentByAll) }
      }

      return { kind: 'admitted' }
    },

    meter(model, visitor) {
      return {
        stream(request) {
          const stream = model.stream(request)

          return {
            text: stream.text,
            async reply() {
              const reply = await stream.reply()

              await spend(visitor, reply.usage.inputTokens + reply.usage.outputTokens)

              return reply
            },
          }
        },
      }
    },

    async quota(visitor) {
      const spent = await visitorTokens.get(visitor)

      return {
        limit: policy.visitorTokens.points,
        used: Math.min(spent?.consumedPoints ?? 0, policy.visitorTokens.points),
        resetsAt: spent ? new Date(Date.now() + spent.msBeforeNext).toISOString() : null,
      }
    },
  }
}
