import type Anthropic from '@anthropic-ai/sdk'
import type { Locale } from '@gravitum/contracts/locale'
import { isClientToolResult, type TutorMessage } from '@gravitum/contracts/tutor'
import { z } from 'zod'

import { collectReply, type CallBound, type ModelPort } from '#/model.ts'
import { SCOPE_SYSTEM_PROMPT } from '#/prompt.ts'
import { SCOPE_TOOL_NAME, toolDefinition } from '#/tools.ts'

export const OFF_TOPIC_REPLY = {
  es: 'Solo puedo ayudarte con la gravedad de Newton y el problema de los tres cuerpos. ¿Quieres, por ejemplo, que veamos por qué la Luna no cae sobre la Tierra?',
  en: 'I can only help with Newton’s gravity and the three-body problem. Would you like to see, for example, why the Moon does not fall onto the Earth?',
} as const satisfies Record<Locale, string>

const SCOPE_MAX_TOKENS = 200

const PREVIOUS_REPLY_EXCERPT = 600

const ScopeVerdictSchema = z.object({ verdict: z.enum(['on_topic', 'off_topic']) })

export type ScopeVerdict = z.infer<typeof ScopeVerdictSchema>['verdict']

const SCOPE_TOOL = toolDefinition(
  SCOPE_TOOL_NAME,
  'Registra si el tutor debe atender el último mensaje del alumno.',
  ScopeVerdictSchema,
)

function textOf(message: TutorMessage) {
  return message.content
    .flatMap(part => (part.type === 'text' ? [part.text] : []))
    .join('\n')
    .trim()
}

function unsealedTail(messages: readonly TutorMessage[]) {
  const lastReply = messages.findLastIndex(message => message.role === 'assistant')

  return { previous: messages[lastReply], tail: messages.slice(lastReply + 1) }
}

const REJECTION_REPLIES: ReadonlySet<string> = new Set(Object.values(OFF_TOPIC_REPLY))

function isRejectionReply(message: TutorMessage) {
  return message.role === 'assistant' && message.content.length === 1 && REJECTION_REPLIES.has(textOf(message))
}

function endsWithToolCall(messages: readonly TutorMessage[]) {
  return messages.at(-1)?.content.some(part => part.type === 'tool_use') ?? false
}

export function withoutRejectedTurns(messages: readonly TutorMessage[]): TutorMessage[] {
  const kept: TutorMessage[] = []
  let pending: TutorMessage[] = []

  for (const message of messages) {
    if (message.role === 'user') {
      pending.push(message)
    } else if (isRejectionReply(message)) {
      if (endsWithToolCall(kept)) kept.pop()

      pending = []
    } else {
      kept.push(...pending, message)
      pending = []
    }
  }

  return [...kept, ...pending]
}

export function continuesToolRound(messages: readonly TutorMessage[]) {
  const { previous, tail } = unsealedTail(messages)

  return previous !== undefined && tail.length > 0 && tail.every(message => !textOf(message))
}

function scopeQuestion(studentText: string, previous: TutorMessage | undefined): Anthropic.MessageParam {
  const previousText = previous ? textOf(previous).slice(-PREVIOUS_REPLY_EXCERPT) : ''

  const lines = [
    previousText ? `Respuesta anterior del tutor (JSON): ${JSON.stringify(previousText)}` : 'Es el primer mensaje.',
    `Mensaje del alumno (JSON): ${JSON.stringify(studentText)}`,
  ]

  return { role: 'user', content: lines.join('\n\n') }
}

async function askVerdict(model: ModelPort, question: Anthropic.MessageParam, signal: AbortSignal) {
  const reply = await collectReply(
    model.stream({
      purpose: 'scope',
      system: [{ type: 'text', text: SCOPE_SYSTEM_PROMPT }],
      messages: [question],
      tools: [SCOPE_TOOL],
      maxTokens: SCOPE_MAX_TOKENS,
      signal,
    }),
  )

  const use = reply.content.find(block => block.type === 'tool_use' && block.name === SCOPE_TOOL_NAME)

  return ScopeVerdictSchema.safeParse(use?.type === 'tool_use' ? use.input : undefined)
}

function toolResultsAreData(previous: TutorMessage | undefined, tail: readonly TutorMessage[]) {
  const calls = (previous?.content ?? []).flatMap(part => (part.type === 'tool_use' ? [part] : []))
  const results = tail.flatMap(message => message.content.flatMap(part => (part.type === 'tool_result' ? [part] : [])))

  if (results.length === 0) return true

  return (
    results.length === calls.length &&
    calls.every(call => {
      const answers = results.filter(result => result.toolUseId === call.id)

      return answers.length === 1 && answers.every(result => isClientToolResult(call, result.content))
    })
  )
}

export async function checkScope(
  model: ModelPort,
  messages: readonly TutorMessage[],
  signal: AbortSignal,
): Promise<ScopeVerdict> {
  const { previous, tail } = unsealedTail(messages)

  if (!toolResultsAreData(previous, tail)) return 'off_topic'

  const studentText = tail.map(textOf).filter(Boolean).join('\n')

  if (!studentText) return 'on_topic'

  const question = scopeQuestion(studentText, previous)
  const first = await askVerdict(model, question, signal)

  if (first.success) return first.data.verdict

  const second = await askVerdict(model, question, signal)

  return second.success ? second.data.verdict : 'off_topic'
}

const MAX_SCOPE_CALLS = 2

export function scopeCallBounds(messages: readonly TutorMessage[]): CallBound[] {
  const { previous, tail } = unsealedTail(messages)
  const studentText = tail.map(textOf).filter(Boolean).join('\n')

  if (!studentText) return []

  const inputChars =
    SCOPE_SYSTEM_PROMPT.length +
    JSON.stringify(SCOPE_TOOL).length +
    JSON.stringify(scopeQuestion(studentText, previous)).length

  return Array.from({ length: MAX_SCOPE_CALLS }, () => ({
    inputChars,
    growthTokens: 0,
    maxOutputTokens: SCOPE_MAX_TOKENS,
  }))
}
