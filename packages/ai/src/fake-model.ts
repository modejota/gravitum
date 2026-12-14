import type Anthropic from '@anthropic-ai/sdk'

import type { ModelChunk, ModelPort, ModelPurpose, ModelReply, ModelRequest } from '#/model.ts'

const USAGE = { inputTokens: 100, outputTokens: 20 }

const FAKE_MODELS: Record<ModelPurpose, string> = {
  scope: 'scope-model',
  turn: 'tutor-model',
  classify: 'tutor-model',
}

export type FakeStep = {
  readonly deltas?: readonly string[]
  readonly reply: Omit<ModelReply, 'model'> & { readonly model?: string }
  readonly paceMs?: number
  readonly hangs?: boolean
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

export function slowStep(paceMs: number, ...deltas: string[]): FakeStep {
  return { ...textStep(...deltas), paceMs }
}

export function stalledStep(...deltas: string[]): FakeStep {
  return { ...textStep(...deltas), hangs: true }
}

export function toolUse(id: string, name: string, input: unknown): Anthropic.ToolUseBlockParam {
  return { type: 'tool_use', id, name, input }
}

export function scopeStep(verdict: 'on_topic' | 'off_topic'): FakeStep {
  return toolStep(toolUse('scope', 'record_scope', { verdict }))
}

const never = () => new Promise<never>(() => undefined)

const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

async function* emitStep(step: FakeStep, purpose: ModelPurpose): AsyncGenerator<ModelChunk> {
  const reply: ModelReply = { ...step.reply, model: step.reply.model ?? FAKE_MODELS[purpose] }

  for (const delta of step.deltas ?? []) {
    if (step.paceMs !== undefined) await pause(step.paceMs)

    yield { type: 'text', text: delta }
  }

  if (step.hangs) await never()

  if (step.paceMs !== undefined) await pause(step.paceMs)

  yield { type: 'reply', reply }
}

export function fakeModel(script: readonly FakeStep[]) {
  const requests: ModelRequest[] = []
  const steps = [...script]

  const port: ModelPort = {
    stream(request) {
      requests.push({ ...request, messages: structuredClone(request.messages) })
      const step = steps.shift()

      if (!step) throw new Error('The fake model ran out of scripted steps')

      return emitStep(step, request.purpose)
    },
  }

  return { port, requests }
}
