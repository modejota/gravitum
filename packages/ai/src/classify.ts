import type Anthropic from '@anthropic-ai/sdk'
import type { Locale } from '@gravitum/contracts/locale'
import {
  ClassificationSchema,
  type Classification,
  type ClassifyRequest,
  type TutorMessage,
} from '@gravitum/contracts/tutor'
import { z } from 'zod'

import { collectReply, type CallBound, type ModelPort, type ModelReply } from '#/model.ts'
import { classifierSystemPrompt } from '#/prompt.ts'
import { checkScope, scopeCallBounds } from '#/scope.ts'
import { CLASSIFICATION_TOOL, CLASSIFICATION_TOOL_NAME } from '#/tools.ts'

const CLASSIFY_MAX_TOKENS = 400

export class ClassificationFailedError extends Error {
  constructor() {
    super('The model did not return a valid classification')
    this.name = 'ClassificationFailedError'
  }
}

const UNCLEAR_FEEDBACK = {
  es: 'No he podido valorar eso. Cuéntame con tus palabras qué crees que pasa con la gravedad en esta situación.',
  en: 'I could not assess that. Tell me in your own words what you think gravity does in this situation.',
} as const satisfies Record<Locale, string>

function unclear(locale: Locale): Classification {
  return { label: 'unclear', feedback: UNCLEAR_FEEDBACK[locale] }
}

function describeRequest(request: ClassifyRequest) {
  const data = { concept: request.concept, question: request.question, studentExplanation: request.explanation }

  return `Datos a clasificar (JSON): ${JSON.stringify(data)}`
}

function questionAsConversation(request: ClassifyRequest): TutorMessage[] {
  return [{ role: 'user', content: [{ type: 'text', text: request.question }] }]
}

function explanationAsConversation(request: ClassifyRequest): TutorMessage[] {
  return [
    { role: 'assistant', content: [{ type: 'text', text: request.question }] },
    { role: 'user', content: [{ type: 'text', text: request.explanation }] },
  ]
}

function trusted(classification: Classification, locale: Locale) {
  return classification.label === 'unclear' ? unclear(locale) : classification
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

export function classifyCallBounds(request: ClassifyRequest): CallBound[] {
  const inputChars =
    classifierSystemPrompt(request.locale).length +
    JSON.stringify(CLASSIFICATION_TOOL).length +
    describeRequest(request).length

  return [
    ...scopeCallBounds(questionAsConversation(request)),
    ...scopeCallBounds(explanationAsConversation(request)),
    { inputChars, growthTokens: 0, maxOutputTokens: CLASSIFY_MAX_TOKENS },
    { inputChars, growthTokens: CLASSIFY_MAX_TOKENS, maxOutputTokens: CLASSIFY_MAX_TOKENS },
  ]
}

export async function classifyExplanation(
  model: ModelPort,
  request: ClassifyRequest,
  signal: AbortSignal,
): Promise<Classification> {
  if ((await checkScope(model, questionAsConversation(request), signal)) === 'off_topic') {
    return unclear(request.locale)
  }

  if ((await checkScope(model, explanationAsConversation(request), signal)) === 'off_topic') {
    return unclear(request.locale)
  }

  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: describeRequest(request) }]

  const first = await attemptClassification(model, request.locale, messages, signal)

  if (first.parsed.success) return trusted(first.parsed.data, request.locale)

  const problem = z.prettifyError(first.parsed.error)

  const second = await attemptClassification(
    model,
    request.locale,
    [...messages, ...retryMessages(first.reply, first.use, problem)],
    signal,
  )

  if (second.parsed.success) return trusted(second.parsed.data, request.locale)

  throw new ClassificationFailedError()
}
