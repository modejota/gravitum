import type Anthropic from '@anthropic-ai/sdk'

import type { ModelPort, ModelReply, ModelRequest } from '#/model.ts'

const USAGE = { inputTokens: 100, outputTokens: 20 }

export type FakeStep = {
  readonly deltas?: readonly string[]
  readonly reply: ModelReply
}

export function textStep(...deltas: string[]): FakeStep {
  return { deltas, reply: { stopReason: 'end_turn', content: [{ type: 'text', text: deltas.join('') }], usage: USAGE } }
}

export function toolStep(...uses: Anthropic.ToolUseBlockParam[]): FakeStep {
  return { reply: { stopReason: 'tool_use', content: uses, usage: USAGE } }
}

export function stopStep(stopReason: string, text = ''): FakeStep {
  return {
    deltas: text ? [text] : [],
    reply: { stopReason, content: text ? [{ type: 'text', text }] : [], usage: USAGE },
  }
}

export function toolUse(id: string, name: string, input: unknown): Anthropic.ToolUseBlockParam {
  return { type: 'tool_use', id, name, input }
}

export function scopeStep(verdict: 'on_topic' | 'off_topic'): FakeStep {
  return toolStep(toolUse('scope', 'record_scope', { verdict }))
}

function* emit(deltas: readonly string[]) {
  yield* deltas
}

export function fakeModel(script: readonly FakeStep[]) {
  const requests: ModelRequest[] = []
  const steps = [...script]

  const port: ModelPort = {
    stream(request) {
      requests.push({ ...request, messages: structuredClone(request.messages) })
      const step = steps.shift()

      if (!step) throw new Error('The fake model ran out of scripted steps')

      return { text: emit(step.deltas ?? []), reply: () => Promise.resolve(step.reply) }
    },
  }

  return { port, requests }
}
