import {
  classifyCallBounds,
  classifyExplanation,
  ClassificationFailedError,
  continuesToolRound,
  modelErrorCode,
  runTutorTurn,
  turnCallBounds,
  withDeadlines,
  type ModelDeadlines,
  type ModelPort,
} from '@gravitum/ai'
import {
  assistantMessage,
  type Classification,
  type ClassifyRequest,
  type ClientToolCall,
  type TurnEvent,
  type TurnRequest,
  type TutorError,
  type TutorStatus,
} from '@gravitum/contracts/tutor'

import type { ConversationSeal } from '#/tutor/conversation-seal.ts'
import { withModelLogging, type RequestLog, type RequestOutcome } from '#/tutor/logging.ts'
import { reservationFor, type Admission, type Reservation, type Turn, type UsageLimits } from '#/tutor/usage-limits.ts'

export type TutorServiceDependencies = {
  readonly model: ModelPort | undefined
  readonly usage: UsageLimits
  readonly seal: ConversationSeal
  readonly deadlines: ModelDeadlines
}

export type CommonRejection =
  | { readonly kind: 'not_configured'; readonly body: TutorError }
  | { readonly kind: 'limited'; readonly body: TutorError; readonly retryAfterSeconds: number }

export type TurnRejection = CommonRejection | { readonly kind: 'tampered'; readonly body: TutorError }

export type TurnStart =
  | TurnRejection
  | { readonly kind: 'ready'; readonly stream: (signal: AbortSignal) => AsyncGenerator<TurnEvent> }

export type ClassificationResult =
  | CommonRejection
  | { readonly kind: 'ok'; readonly classification: Classification }
  | { readonly kind: 'failed'; readonly body: TutorError }

const NOT_CONFIGURED: TutorError = { error: 'not_configured' }

const TAMPERED: TutorError = { error: 'tampered' }

function rejectionBody(admission: Exclude<Admission, { kind: 'admitted' }>): TutorError {
  const retryAfter = admission.retryAfterSeconds

  if (admission.kind === 'rate_limited') return { error: 'rate_limited', retryAfter }

  return { error: admission.scope === 'global' ? 'global_quota_exhausted' : 'quota_exhausted', retryAfter }
}

function outcomeOf(event: TurnEvent): RequestOutcome | undefined {
  if (event.type === 'error') return 'error'

  if (event.type === 'tool-calls') return 'ok'

  if (event.type !== 'done') return undefined

  if (event.reason === 'off_topic') return 'off_topic'

  return event.reason === 'refusal' ? 'refused' : 'ok'
}

async function* sealedTurn(model: ModelPort, request: TurnRequest, seal: ConversationSeal, signal: AbortSignal) {
  let text = ''

  for await (const event of runTutorTurn(model, request, signal)) {
    if (event.type === 'text-delta') text += event.text

    if (event.type === 'done' || event.type === 'tool-calls') {
      const calls: readonly ClientToolCall[] = event.type === 'tool-calls' ? event.calls : []
      const reply = assistantMessage(text, calls)

      if (reply) yield { type: 'seal', seal: seal.sign([...request.messages, reply]) } satisfies TurnEvent
    }

    yield event
  }
}

export function createTutorService({ model, usage, seal, deadlines }: TutorServiceDependencies) {
  function prepareModel(base: ModelPort, reservation: Reservation, log: RequestLog) {
    const bounded = withDeadlines(base, deadlines)

    return {
      model: reservation.meter(withModelLogging(bounded, log)),
      close: () => bounded.close(),
    }
  }

  async function admit(
    visitor: string,
    turn: Turn,
    estimatedTokens: number,
    log: RequestLog,
  ): Promise<CommonRejection | { readonly kind: 'admitted'; readonly reservation: Reservation }> {
    const verdict = await usage.admit(visitor, turn, estimatedTokens)

    if (verdict.kind === 'admitted') return verdict

    log.tutorRequest('limited')

    return { kind: 'limited', body: rejectionBody(verdict), retryAfterSeconds: verdict.retryAfterSeconds }
  }

  return {
    async status(visitor: string): Promise<TutorStatus> {
      return { ai: model ? 'live' : 'off', quota: await usage.quota(visitor) }
    },

    async startTurn(visitor: string, request: TurnRequest, log: RequestLog): Promise<TurnStart> {
      if (!model) {
        log.tutorRequest('unavailable')

        return { kind: 'not_configured', body: NOT_CONFIGURED }
      }

      if (!seal.covers(request.messages, request.seal)) {
        log.tutorRequest('tampered')

        return { kind: 'tampered', body: TAMPERED }
      }

      const admission = await admit(
        visitor,
        continuesToolRound(request.messages) ? 'continuation' : 'question',
        reservationFor(turnCallBounds(request)),
        log,
      )

      if (admission.kind !== 'admitted') return admission

      const { reservation } = admission

      const activeModel = model

      return {
        kind: 'ready',
        async *stream(signal) {
          const turnModel = prepareModel(activeModel, reservation, log)
          let outcome: RequestOutcome | undefined

          try {
            for await (const event of sealedTurn(turnModel.model, request, seal, signal)) {
              outcome = outcomeOf(event) ?? outcome
              yield event
            }
          } catch {
            if (!signal.aborted) {
              outcome = 'error'
              yield { type: 'error', code: 'failed' }
            }
          } finally {
            turnModel.close()
            await reservation.settle()
            log.tutorRequest(outcome ?? 'aborted')
          }
        },
      }
    },

    async classify(
      visitor: string,
      request: ClassifyRequest,
      log: RequestLog,
      signal: AbortSignal,
    ): Promise<ClassificationResult> {
      if (!model) {
        log.tutorRequest('unavailable')

        return { kind: 'not_configured', body: NOT_CONFIGURED }
      }

      const admission = await admit(visitor, 'question', reservationFor(classifyCallBounds(request)), log)

      if (admission.kind !== 'admitted') return admission

      const { reservation } = admission
      const turnModel = prepareModel(model, reservation, log)

      try {
        const classification = await classifyExplanation(turnModel.model, request, signal)

        log.tutorRequest('ok')

        return { kind: 'ok', classification }
      } catch (error) {
        log.tutorRequest(signal.aborted ? 'aborted' : 'error')

        if (error instanceof ClassificationFailedError) {
          return { kind: 'failed', body: { error: 'classification_failed' } }
        }

        return { kind: 'failed', body: { error: modelErrorCode(error) } }
      } finally {
        turnModel.close()
        await reservation.settle()
      }
    },
  }
}
