import type Anthropic from '@anthropic-ai/sdk'
import type { Locale } from '@gravitum/contracts/locale'
import { ClassificationSchema, type Classification, type ClassifyRequest } from '@gravitum/contracts/tutor'
import { z } from 'zod'

import { collectReply, type ModelPort, type ModelReply } from '#/model.ts'
import { classifierSystemPrompt } from '#/prompt.ts'
import { CLASSIFICATION_TOOL, CLASSIFICATION_TOOL_NAME } from '#/tools.ts'

export const CLASSIFY_MAX_TOKENS = 400

export class ClassificationFailedError extends Error {
  constructor() {
    super('The model did not return a valid classification')
    this.name = 'ClassificationFailedError'
  }
}

function describeRequest(request: ClassifyRequest) {
  return `Concepto: ${request.concept}\nPregunta: ${request.question}\nExplicación del alumno: ${request.explanation}`
}

function classificationUse(reply: ModelReply) {
  return reply.content.find(block => block.type === 'tool_use' && block.name === CLASSIFICATION_TOOL_NAME)
}

function retryMessages(
  reply: ModelReply,
  use: Anthropic.ToolUseBlockParam | Anthropic.TextBlockParam | undefined,
  problem: string,
): Anthropic.MessageParam[] {
  const feedback: Anthropic.ContentBlockParam =
    use?.type === 'tool_use'
      ? { type: 'tool_result', tool_use_id: use.id, content: problem, is_error: true }
      : { type: 'text', text: `Debes llamar a ${CLASSIFICATION_TOOL_NAME}. ${problem}` }

  return [
    {
      role: 'assistant',
      content: reply.content.length > 0 ? reply.content : [{ type: 'text', text: '(sin respuesta)' }],
    },
    { role: 'user', content: [feedback] },
  ]
}

async function attemptClassification(
  model: ModelPort,
  locale: Locale,
  messages: Anthropic.MessageParam[],
  signal: AbortSignal,
) {
  const reply = await collectReply(
    model.stream({
      purpose: 'classify',
      system: [{ type: 'text', text: classifierSystemPrompt(locale) }],
      messages,
      tools: [CLASSIFICATION_TOOL],
      maxTokens: CLASSIFY_MAX_TOKENS,
      signal,
    }),
  )

  const use = classificationUse(reply)

  return { reply, use, parsed: ClassificationSchema.safeParse(use?.type === 'tool_use' ? use.input : undefined) }
}

export async function classifyExplanation(
  model: ModelPort,
  request: ClassifyRequest,
  signal: AbortSignal,
): Promise<Classification> {
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: describeRequest(request) }]

  const first = await attemptClassification(model, request.locale, messages, signal)

  if (first.parsed.success) return first.parsed.data

  const problem = z.prettifyError(first.parsed.error)

  const second = await attemptClassification(
    model,
    request.locale,
    [...messages, ...retryMessages(first.reply, first.use, problem)],
    signal,
  )

  if (second.parsed.success) return second.parsed.data

  throw new ClassificationFailedError()
}
