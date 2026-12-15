import type { CallBound, ModelPort, ModelRequest } from '@gravitum/ai'
import type { TutorQuota } from '@gravitum/contracts/tutor'
import type { Redis } from 'ioredis'

import { createUsageRepository, type RateWindow, type TokenBuckets } from '#/tutor/usage-repository.ts'

export type UsagePolicy = {
  readonly requests: RateWindow
  readonly visitorTokens: RateWindow
  readonly visitorDailyTokens: RateWindow
  readonly globalTokens: RateWindow
  readonly continuationGrace: number
}

export const TUTOR_USAGE_POLICY: UsagePolicy = {
  requests: { points: 80, duration: 60 },
  visitorTokens: { points: 250_000, duration: 2 * 60 * 60 },
  visitorDailyTokens: { points: 600_000, duration: 24 * 60 * 60 },
  globalTokens: { points: 12_000_000, duration: 24 * 60 * 60 },
  continuationGrace: 0.2,
}

export type Reservation = {
  meter(model: ModelPort): ModelPort
  settle(): Promise<void>
}

export type Admission =
  | { readonly kind: 'admitted'; readonly reservation: Reservation }
  | { readonly kind: 'rate_limited'; readonly retryAfterSeconds: number }
  | { readonly kind: 'quota_exhausted'; readonly scope: 'visitor' | 'global'; readonly retryAfterSeconds: number }

export type Turn = 'question' | 'continuation'

export type UsageLimits = {
  admit(visitor: string, turn: Turn, estimatedTokens: number): Promise<Admission>
  quota(visitor: string): Promise<TutorQuota | null>
}

const NO_RESERVATION: Reservation = { meter: model => model, settle: () => Promise.resolve() }

export const UNLIMITED_USAGE: UsageLimits = {
  admit: () => Promise.resolve({ kind: 'admitted', reservation: NO_RESERVATION }),
  quota: () => Promise.resolve(null),
}

const CHARS_PER_TOKEN = 3

export function tokensOfChars(chars: number) {
  return Math.ceil(chars / CHARS_PER_TOKEN)
}

export function estimateTokens(text: string) {
  return tokensOfChars(text.length)
}

export function reservationFor(bounds: readonly CallBound[]) {
  return bounds.reduce(
    (total, { inputChars, growthTokens, maxOutputTokens }) =>
      total + tokensOfChars(inputChars) + growthTokens + maxOutputTokens,
    0,
  )
}

function estimateInputTokens({ system, messages, tools }: ModelRequest) {
  return estimateTokens(JSON.stringify([system, messages, tools]))
}

function secondsUntil(msBeforeNext: number) {
  return Math.max(1, Math.ceil(msBeforeNext / 1000))
}

export function createUsageLimits(redis: Redis | undefined, policy = TUTOR_USAGE_POLICY): UsageLimits {
  const repository = createUsageRepository(redis, policy)

  function reservation(visitor: string, reserved: TokenBuckets, estimatedTokens: number): Reservation {
    let unspent = estimatedTokens

    async function charge(tokens: number) {
      const covered = Math.min(unspent, tokens)

      unspent -= covered
      await repository.recordTokens(visitor, tokens - covered)
    }

    return {
      meter: model => ({
        async *stream(request) {
          const floor = estimateInputTokens(request)

          await charge(floor)

          for await (const chunk of model.stream(request)) {
            if (chunk.type === 'reply') {
              const actual = chunk.reply.usage.inputTokens + chunk.reply.usage.outputTokens

              if (actual >= floor) await charge(actual - floor)
              else unspent += floor - actual
            }

            yield chunk
          }
        },
      }),

      async settle() {
        const refund = unspent

        unspent = 0

        if (refund > 0) await repository.refundTokens(visitor, refund, reserved)
      },
    }
  }

  return {
    async admit(visitor, turn, estimatedTokens) {
      const requestVerdict = await repository.consumeRequest(visitor)

      if (!requestVerdict.allowed) {
        return { kind: 'rate_limited', retryAfterSeconds: secondsUntil(requestVerdict.msBeforeNext) }
      }

      const reserved = await repository.reserveTokens(visitor, estimatedTokens)

      const overBudget = [
        { scope: 'visitor', bucket: reserved.visitor, limit: policy.visitorTokens.points },
        { scope: 'visitor', bucket: reserved.visitorDaily, limit: policy.visitorDailyTokens.points },
        { scope: 'global', bucket: reserved.global, limit: policy.globalTokens.points },
      ] as const

      function refusedAt(allowance: number) {
        return overBudget.find(
          ({ bucket, limit }) =>
            bucket.consumedPoints - estimatedTokens >= limit * allowance || bucket.consumedPoints > limit * allowance,
        )
      }

      const refused = refusedAt(1)

      const graceApplies = refused !== undefined && turn === 'continuation' && !refusedAt(1 + policy.continuationGrace)

      if (refused && !(graceApplies && (await repository.claimGrace(visitor)))) {
        await repository.refundTokens(visitor, estimatedTokens, reserved)

        return {
          kind: 'quota_exhausted',
          scope: refused.scope,
          retryAfterSeconds: secondsUntil(refused.bucket.msBeforeNext),
        }
      }

      return { kind: 'admitted', reservation: reservation(visitor, reserved, estimatedTokens) }
    },

    async quota(visitor) {
      const spent = await repository.readVisitorTokens(visitor)

      const windows = [
        { limit: policy.visitorTokens.points, reading: spent.visitor },
        { limit: policy.visitorDailyTokens.points, reading: spent.visitorDaily },
      ].map(({ limit, reading }) => ({
        limit,
        used: Math.max(0, Math.min(reading?.consumedPoints ?? 0, limit)),
        resetsAt: reading ? new Date(reading.resetsAt).toISOString() : null,
      }))

      return windows.reduce((tightest, window) =>
        window.limit - window.used < tightest.limit - tightest.used ? window : tightest,
      )
    },
  }
}
