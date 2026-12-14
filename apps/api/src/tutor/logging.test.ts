import type { ModelPort, ModelRequest } from '@gravitum/ai'
import { describe, expect, it } from 'vitest'

import { withModelLogging, type ModelCall } from '#/tutor/logging.ts'

function request(signal: AbortSignal): ModelRequest {
  return { purpose: 'turn', system: [], messages: [], tools: [], maxTokens: 10, signal }
}

function recorder() {
  const calls: ModelCall[] = []

  return { calls, log: { modelCall: (call: ModelCall) => calls.push(call), tutorRequest: () => undefined } }
}

function* failingText(error: Error) {
  yield 'a'

  throw error
}

function rejectWith(error: Error): Promise<never> {
  return Promise.reject(error)
}

function failingModel(error: Error): ModelPort {
  return {
    stream() {
      return { text: failingText(error), reply: () => rejectWith(error) }
    },
  }
}

async function consume(text: AsyncIterable<string> | Iterable<string>) {
  for await (const delta of text) expect(delta).toBeTypeOf('string')
}

async function drain(model: ModelPort, signal: AbortSignal) {
  const stream = model.stream(request(signal))

  await consume(stream.text).catch(() => undefined)
  await stream.reply().catch(() => undefined)
}

describe('withModelLogging', () => {
  it('GIVEN a model that fails while streaming, WHEN the stream is consumed, THEN exactly one error call is recorded', async () => {
    const { calls, log } = recorder()

    await drain(withModelLogging(failingModel(new Error('boom')), log), new AbortController().signal)

    expect(calls).toEqual([{ purpose: 'turn', outcome: 'error', latencyMs: expect.any(Number) }])
  })

  it('GIVEN a model that fails after the browser left, WHEN the stream is consumed, THEN the call is recorded as aborted', async () => {
    const { calls, log } = recorder()

    await drain(withModelLogging(failingModel(new Error('aborted')), log), AbortSignal.abort())

    expect(calls).toEqual([expect.objectContaining({ outcome: 'aborted' })])
  })
})
