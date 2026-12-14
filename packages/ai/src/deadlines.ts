import type { ModelChunk, ModelPort } from '#/model.ts'

export type ModelDeadlines = {
  readonly requestMs: number
  readonly firstTokenMs: number
  readonly stallMs: number
  readonly turnMs: number
}

export type ScopedModelPort = ModelPort & {
  close(): void
}

type Limit = 'request' | 'first_token' | 'stall' | 'turn'

export class ModelTimeoutError extends Error {
  readonly limit: Limit

  constructor(limit: Limit) {
    super(`The model exceeded its ${limit} deadline`)
    this.limit = limit
  }
}

function startTimer(controller: AbortController, limit: Limit, ms: number) {
  return setTimeout(() => controller.abort(new ModelTimeoutError(limit)), ms).unref()
}

function rejectsWhenAborted(signal: AbortSignal) {
  const aborted = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })

  aborted.catch(() => undefined)

  return aborted
}

export function withDeadlines(model: ModelPort, deadlines: ModelDeadlines): ScopedModelPort {
  const turn = new AbortController()
  let turnTimer: NodeJS.Timeout | undefined

  return {
    close() {
      clearTimeout(turnTimer)
      turnTimer = undefined
    },

    async *stream(request): AsyncGenerator<ModelChunk> {
      turnTimer ??= startTimer(turn, 'turn', deadlines.turnMs)

      const call = new AbortController()
      const expiry = AbortSignal.any([call.signal, turn.signal])

      expiry.throwIfAborted()

      const requestTimer = startTimer(call, 'request', deadlines.requestMs)
      const stopped = AbortSignal.any([request.signal, expiry])
      const expired = rejectsWhenAborted(stopped)
      let watch: NodeJS.Timeout | undefined

      const watchFor = (limit: Limit, ms: number) => {
        clearTimeout(watch)
        watch = startTimer(call, limit, ms)
      }

      const inner = model.stream({ ...request, signal: stopped })
      const iterator = inner[Symbol.asyncIterator]()

      let limit: Limit = 'first_token'

      try {
        for (;;) {
          watchFor(limit, limit === 'first_token' ? deadlines.firstTokenMs : deadlines.stallMs)

          const next = await Promise.race([iterator.next(), expired])

          if (next.done) return

          limit = 'stall'
          yield next.value
        }
      } finally {
        clearTimeout(watch)
        clearTimeout(requestTimer)
        Promise.resolve(iterator.return?.()).catch(() => undefined)
      }
    },
  }
}
