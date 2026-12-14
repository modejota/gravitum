import type { ModelPort } from '@gravitum/ai'
import type { TutorQuota } from '@gravitum/contracts/tutor'
import type { Redis } from 'ioredis'

import { createUsageRepository, type RateWindow } from '#/tutor/usage-repository.ts'

export type UsagePolicy = {
  readonly requests: RateWindow
  readonly visitorTokens: RateWindow
  readonly globalTokens: RateWindow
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

function secondsUntil(msBeforeNext: number) {
  return Math.max(1, Math.ceil(msBeforeNext / 1000))
}

export function createUsageLimits(redis: Redis | undefined, policy = TUTOR_USAGE_POLICY): UsageLimits {
  const repository = createUsageRepository(redis, policy)

  return {
    async admit(visitor, turn) {
      const requestVerdict = await repository.consumeRequest(visitor)

      if (!requestVerdict.allowed) {
        return { kind: 'rate_limited', retryAfterSeconds: secondsUntil(requestVerdict.msBeforeNext) }
      }

      const [spentByVisitor, spentByAll] = await Promise.all([
        repository.readVisitorTokens(visitor),
        repository.readGlobalTokens(),
      ])

      const allowance = turn === 'continuation' ? 1 + policy.continuationGrace : 1

      if (spentByVisitor && spentByVisitor.consumedPoints >= policy.visitorTokens.points * allowance) {
        return {
          kind: 'quota_exhausted',
          scope: 'visitor',
          retryAfterSeconds: secondsUntil(spentByVisitor.msBeforeNext),
        }
      }

      if (spentByAll && spentByAll.consumedPoints >= policy.globalTokens.points * allowance) {
        return { kind: 'quota_exhausted', scope: 'global', retryAfterSeconds: secondsUntil(spentByAll.msBeforeNext) }
      }

      return { kind: 'admitted' }
    },

    meter(model, visitor) {
      return {
        async *stream(request) {
          for await (const chunk of model.stream(request)) {
            if (chunk.type === 'reply') {
              await repository.recordTokens(visitor, chunk.reply.usage.inputTokens + chunk.reply.usage.outputTokens)
            }

            yield chunk
          }
        },
      }
    },

    async quota(visitor) {
      const spent = await repository.readVisitorTokens(visitor)

      return {
        limit: policy.visitorTokens.points,
        used: Math.min(spent?.consumedPoints ?? 0, policy.visitorTokens.points),
        resetsAt: spent ? new Date(Date.now() + spent.msBeforeNext).toISOString() : null,
      }
    },
  }
}
