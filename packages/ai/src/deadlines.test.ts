import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ModelTimeoutError, withDeadlines, type ModelDeadlines } from '#/deadlines.ts'
import { describeModelError } from '#/errors.ts'
import { fakeModel, slowStep, stalledStep, textStep } from '#/fake-model.ts'
import { collectReply, type ModelReply, type ModelRequest, type ModelStream } from '#/model.ts'

const deadlines: ModelDeadlines = {
  requestMs: 10_000,
  firstTokenMs: 3000,
  stallMs: 2000,
  turnMs: 15_000,
}

function requestWith(signal = new AbortController().signal, purpose: ModelRequest['purpose'] = 'turn'): ModelRequest {
  return { purpose, system: [], messages: [], tools: [], maxTokens: 10, signal }
}

async function drain(stream: ModelStream) {
  const deltas: string[] = []
  let reply: ModelReply | undefined

  for await (const chunk of stream) {
    if (chunk.type === 'text') deltas.push(chunk.text)
    else reply = chunk.reply
  }

  return { deltas, reply }
}

async function failureOf(work: Promise<unknown>, advanceMs: number) {
  const outcome = work.then(
    () => undefined,
    (error: unknown) => error,
  )

  await vi.advanceTimersByTimeAsync(advanceMs)

  return outcome
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('withDeadlines', () => {
  it('GIVEN a model that answers promptly, WHEN it streams, THEN text and reply pass through untouched', async () => {
    const { port } = fakeModel([textStep('Hola', ' mundo')])
    const bounded = withDeadlines(port, deadlines)
    const { deltas, reply } = await drain(bounded.stream(requestWith()))

    bounded.close()

    expect(deltas).toEqual(['Hola', ' mundo'])
    expect(reply?.stopReason).toBe('end_turn')
  })

  it('GIVEN a model that never sends its first chunk, WHEN the first-token deadline passes, THEN the call fails as unavailable', async () => {
    const { port } = fakeModel([stalledStep()])
    const bounded = withDeadlines(port, deadlines)

    const error = await failureOf(drain(bounded.stream(requestWith())), 3000)

    bounded.close()

    expect(error).toBeInstanceOf(ModelTimeoutError)
    expect(describeModelError(error)).toEqual({ code: 'unavailable' })
  })

  it('GIVEN a scope call that only collects the final reply, WHEN it hangs before its first chunk, THEN the first-token deadline still cuts it off', async () => {
    const { port } = fakeModel([stalledStep()])
    const bounded = withDeadlines(port, deadlines)

    const error = await failureOf(collectReply(bounded.stream(requestWith(undefined, 'scope'))), 3000)

    bounded.close()

    expect(error).toMatchObject({ limit: 'first_token' })
  })

  it('GIVEN a model that goes quiet mid-answer, WHEN the stall deadline passes, THEN the call fails', async () => {
    const { port } = fakeModel([stalledStep('Hola')])
    const bounded = withDeadlines(port, deadlines)

    const error = await failureOf(drain(bounded.stream(requestWith())), 2500)

    bounded.close()

    expect(error).toMatchObject({ limit: 'stall' })
  })

  it('GIVEN a model that keeps sending text slower than the stall limit allows overall, WHEN each gap is short, THEN it is not cut off', async () => {
    const { port } = fakeModel([slowStep(1500, 'a', 'b', 'c', 'd')])
    const bounded = withDeadlines(port, deadlines)
    const received = drain(bounded.stream(requestWith()))

    await vi.advanceTimersByTimeAsync(8000)

    const { deltas } = await received

    bounded.close()

    expect(deltas).toEqual(['a', 'b', 'c', 'd'])
  })

  it('GIVEN a model streaming steadily past the request deadline, WHEN the request deadline passes, THEN the call fails', async () => {
    const { port } = fakeModel([slowStep(1500, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h')])
    const bounded = withDeadlines(port, deadlines)

    const error = await failureOf(drain(bounded.stream(requestWith())), 10_000)

    bounded.close()

    expect(error).toMatchObject({ limit: 'request' })
  })

  it('GIVEN several calls in one turn, WHEN the turn deadline passes, THEN the next call is refused without reaching the model', async () => {
    const { port, requests } = fakeModel([slowStep(1000, 'a'), textStep('late')])
    const bounded = withDeadlines(port, { ...deadlines, turnMs: 5000 })

    const done = drain(bounded.stream(requestWith()))

    await vi.advanceTimersByTimeAsync(2000)
    await done
    await vi.advanceTimersByTimeAsync(5000)

    await expect(drain(bounded.stream(requestWith()))).rejects.toBeInstanceOf(ModelTimeoutError)
    expect(requests).toHaveLength(1)

    bounded.close()
  })

  it('GIVEN a deadline that expires, WHEN the model is called, THEN the underlying request is aborted', async () => {
    const { port, requests } = fakeModel([stalledStep()])
    const bounded = withDeadlines(port, deadlines)

    await failureOf(drain(bounded.stream(requestWith())), 3000)

    bounded.close()

    expect(requests[0]?.signal.aborted).toBe(true)
  })

  it('GIVEN the client disconnects, WHEN the call is in flight, THEN the underlying request is aborted too', async () => {
    const disconnected = new AbortController()
    const { port, requests } = fakeModel([stalledStep()])
    const bounded = withDeadlines(port, deadlines)

    const iterator = bounded.stream(requestWith(disconnected.signal))[Symbol.asyncIterator]()
    const pending = iterator.next().catch(() => undefined)

    await Promise.resolve()
    disconnected.abort()
    await iterator.return?.()
    await pending
    bounded.close()

    expect(requests[0]?.signal.aborted).toBe(true)
  })
})
