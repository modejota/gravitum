import {
  TUTOR_PROMPT_VERSION,
  modelFor,
  type AiConfig,
  type ModelPort,
  type ModelPurpose,
  type ModelReply,
} from '@gravitum/ai'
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

export type LoggedModels = Pick<AiConfig, 'AI_MODEL' | 'AI_SCOPE_MODEL'>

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

export function createRequestLog(logger: Logger, context: RequestContext, models: LoggedModels): RequestLog {
  const startedAt = performance.now()
  const base = { ...context, promptVersion: TUTOR_PROMPT_VERSION }

  return {
    modelCall({ purpose, outcome, latencyMs, reply }) {
      const fields = {
        event: 'model_call',
        ...base,
        model: modelFor(models, purpose),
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
    stream(request) {
      const startedAt = performance.now()
      const stream = model.stream(request)
      let recorded = false

      const record = (outcome: ModelCallOutcome, reply?: ModelReply) => {
        if (recorded) return

        recorded = true
        log.modelCall({ purpose: request.purpose, outcome, latencyMs: elapsedSince(startedAt), reply })
      }

      const failure = () => (request.signal.aborted ? 'aborted' : 'error')

      async function* loggedText() {
        try {
          for await (const delta of stream.text) yield delta
        } catch (error) {
          record(failure())

          throw error
        }
      }

      return {
        text: loggedText(),
        async reply() {
          try {
            const reply = await stream.reply()

            record('ok', reply)

            return reply
          } catch (error) {
            record(failure())

            throw error
          }
        },
      }
    },
  }
}
