import {
  ClassificationSchema,
  TurnEventSchema,
  TutorErrorSchema,
  TutorStatusSchema,
  type ClassifyRequest,
  type TurnEvent,
  type TurnRequest,
  type TutorError,
} from '@gravitum/contracts/tutor'
import { EventSourceParserStream } from 'eventsource-parser/stream'

export class TutorRequestError extends Error {
  readonly failure: TutorError

  constructor(failure: TutorError) {
    super(failure.error)
    this.failure = failure
  }
}

const UNREACHABLE: TutorError = { error: 'unavailable' }

async function failureOf(response: Response) {
  const parsed = TutorErrorSchema.safeParse(await response.json().catch(() => undefined))

  return new TutorRequestError(parsed.success ? parsed.data : UNREACHABLE)
}

async function post(path: string, body: unknown, signal?: AbortSignal) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: signal ?? null,
  }).catch((error: unknown) => {
    if (signal?.aborted) throw error

    throw new TutorRequestError(UNREACHABLE)
  })

  if (!response.ok) throw await failureOf(response)

  return response
}

export async function* streamTurn(request: TurnRequest, signal: AbortSignal): AsyncGenerator<TurnEvent> {
  const response = await post('/api/tutor/turn', request, signal)

  if (!response.body) throw new TutorRequestError(UNREACHABLE)

  const events = response.body.pipeThrough(new TextDecoderStream()).pipeThrough(new EventSourceParserStream())

  for await (const message of events) yield TurnEventSchema.parse(JSON.parse(message.data))
}

export async function classifyExplanation(request: ClassifyRequest) {
  const response = await post('/api/tutor/classify', request)

  return ClassificationSchema.parse(await response.json())
}

export async function fetchStatus() {
  const response = await fetch('/api/tutor/status')

  if (!response.ok) throw await failureOf(response)

  return TutorStatusSchema.parse(await response.json())
}
