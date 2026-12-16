import type { ModelChunk, ModelPort } from '#/model.ts'

export type ModelDeadlines = {
  readonly requestMs: number
  readonly firstTokenMs: number
  readonly stallMs: number
  readonly turnMs: number
}

type ScopedModelPort = ModelPort & {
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

function chunksWithinLimits(
  chunks: AsyncIterator<ModelChunk>,
  expired: Promise<never>,
  startWait: (limit: Limit) => void,
): AsyncIterable<ModelChunk> {
  let limit: Limit = 'first_token'

  return {
    [Symbol.asyncIterator]: () => ({
      next() {
        startWait(limit)
        limit = 'stall'

        return Promise.race([chunks.next(), expired])
      },
    }),
  }
}

export function withDeadlines(model: ModelPort, deadlines: ModelDeadlines): ScopedModelPort {
  const turn = new AbortController()
  let turnTimer: NodeJS.Timeout | undefined

  return {
    close() {
      clearTimeout(turnTimer)
      turnTimer = undefined
    },

    async *stream(request) {
      turnTimer ??= startTimer(turn, 'turn', deadlines.turnMs)

      const call = new AbortController()
      const expiry = AbortSignal.any([call.signal, turn.signal])

      expiry.throwIfAborted()

      const requestTimer = startTimer(call, 'request', deadlines.requestMs)
      const stopped = AbortSignal.any([request.signal, expiry])
      const expired = rejectsWhenAborted(stopped)
      let watch: NodeJS.Timeout | undefined

      const startWait = (limit: Limit) => {
        clearTimeout(watch)
        watch = startTimer(call, limit, limit === 'first_token' ? deadlines.firstTokenMs : deadlines.stallMs)
      }

      const iterator = model.stream({ ...request, signal: stopped })[Symbol.asyncIterator]()

      try {
        yield* chunksWithinLimits(iterator, expired, startWait)
      } finally {
        clearTimeout(watch)
        clearTimeout(requestTimer)
        Promise.resolve(iterator.return?.()).catch(() => undefined)
      }
    },
  }
}
