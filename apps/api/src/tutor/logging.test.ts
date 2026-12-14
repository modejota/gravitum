import { collectReply, type ModelChunk, type ModelPort, type ModelRequest } from '@gravitum/ai'
import { describe, expect, it } from 'vitest'

import { withModelLogging, type ModelCall } from '#/tutor/logging.ts'

function request(signal: AbortSignal): ModelRequest {
  return { purpose: 'turn', system: [], messages: [], tools: [], maxTokens: 10, signal }
}

function recorder() {
  const calls: ModelCall[] = []

  return { calls, log: { modelCall: (call: ModelCall) => calls.push(call), tutorRequest: () => undefined } }
}

function failingChunks(error: Error): AsyncIterable<ModelChunk> {
  return {
    [Symbol.asyncIterator]() {
      let sent = false

      return {
        next() {
          if (!sent) {
            sent = true

            return Promise.resolve({ done: false, value: { type: 'text', text: 'a' } })
          }

          return Promise.reject(error)
        },
      }
    },
  }
}

function failingModel(error: Error): ModelPort {
  return {
    stream: () => failingChunks(error),
  }
}

async function drain(model: ModelPort, signal: AbortSignal) {
  await collectReply(model.stream(request(signal))).catch(() => undefined)
}

describe('withModelLogging', () => {
  it('GIVEN a model that fails while streaming, WHEN the stream is consumed, THEN exactly one error call is recorded', async () => {
    const { calls, log } = recorder()

    await drain(withModelLogging(failingModel(new Error('boom')), log), new AbortController().signal)

    expect(calls).toEqual([{ purpose: 'turn', outcome: 'error', latencyMs: expect.any(Number), reply: undefined }])
  })

  it('GIVEN a model that throws synchronously on stream start, WHEN the stream is consumed, THEN the error call is still recorded', async () => {
    const { calls, log } = recorder()

    const syncThrowing: ModelPort = {
      stream() {
        throw new Error('sync boom')
      },
    }

    await drain(withModelLogging(syncThrowing, log), new AbortController().signal)

    expect(calls).toEqual([{ purpose: 'turn', outcome: 'error', latencyMs: expect.any(Number), reply: undefined }])
  })

  it('GIVEN a model that fails after the browser left, WHEN the stream is consumed, THEN the call is recorded as aborted', async () => {
    const { calls, log } = recorder()

    await drain(withModelLogging(failingModel(new Error('aborted')), log), AbortSignal.abort())

    expect(calls).toEqual([expect.objectContaining({ outcome: 'aborted' })])
  })
})
