import { TUTOR_PROMPT_VERSION, type ModelChunk, type ModelPort, type ModelPurpose, type ModelReply } from '@gravitum/ai'
import pino, { type DestinationStream, type Logger } from 'pino'

export type RequestOutcome =
  | 'ok'
  | 'refused'
  | 'limited'
  | 'off_topic'
  | 'tampered'
  | 'unavailable'
  | 'error'
  | 'aborted'

type ModelCallOutcome = Extract<RequestOutcome, 'ok' | 'error' | 'aborted'>

export type ModelCall = {
  readonly purpose: ModelPurpose
  readonly outcome: ModelCallOutcome
  readonly latencyMs: number
  readonly reply?: ModelReply | undefined
}

export type RequestLog = {
  modelCall(call: ModelCall): void
  tutorRequest(outcome: RequestOutcome): void
}

export type RequestContext = { readonly requestId: string; readonly route: string }

export function createLogger(destination?: DestinationStream): Logger {
  return pino(
    {
      base: null,
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: label => ({ level: label }) },
    },
    destination,
  )
}

function elapsedSince(startedAt: number) {
  return Math.round(performance.now() - startedAt)
}

export function createRequestLog(logger: Logger, context: RequestContext): RequestLog {
  const startedAt = performance.now()
  const base = { ...context, promptVersion: TUTOR_PROMPT_VERSION }

  return {
    modelCall({ purpose, outcome, latencyMs, reply }) {
      const fields = {
        event: 'model_call',
        ...base,
        model: reply?.model,
        purpose,
        inputTokens: reply?.usage.inputTokens,
        outputTokens: reply?.usage.outputTokens,
        latencyMs,
        stopReason: reply?.stopReason,
        outcome,
      }

      if (outcome === 'error') logger.error(fields)
      else logger.info(fields)
    },

    tutorRequest(outcome) {
      const fields = { event: 'tutor_request', ...base, latencyMs: elapsedSince(startedAt), outcome }

      if (outcome === 'error') logger.error(fields)
      else logger.info(fields)
    },
  }
}

export function withModelLogging(model: ModelPort, log: RequestLog): ModelPort {
  return {
    async *stream(request): AsyncGenerator<ModelChunk> {
      const startedAt = performance.now()
      let reply: ModelReply | undefined

      try {
        for await (const chunk of model.stream(request)) {
          if (chunk.type === 'reply') reply = chunk.reply

          yield chunk
        }

        log.modelCall({ purpose: request.purpose, outcome: 'ok', latencyMs: elapsedSince(startedAt), reply })
      } catch (error) {
        log.modelCall({
          purpose: request.purpose,
          outcome: request.signal.aborted ? 'aborted' : 'error',
          latencyMs: elapsedSince(startedAt),
          reply,
        })

        throw error
      }
    },
  }
}
