import type Anthropic from '@anthropic-ai/sdk'
import {
  ClientToolCallSchema,
  type ClientToolCall,
  type TurnEvent,
  type TurnRequest,
  type TutorMessage,
} from '@gravitum/contracts/tutor'
import { z } from 'zod'

import { modelErrorCode } from '#/errors.ts'
import type { CallBound, ModelPort, ModelReply, ModelRequest } from '#/model.ts'
import { systemBlocks } from '#/prompt.ts'
import { checkScope, OFF_TOPIC_REPLY, scopeCallBounds, withoutRejectedTurns } from '#/scope.ts'
import {
  fromModelInput,
  isClientTool,
  isServerTool,
  runServerTool,
  SERVER_TOOL_DEFINITIONS,
  toModelInput,
  TUTOR_TOOLS,
} from '#/tools.ts'

const MAX_SERVER_TOOL_ITERATIONS = 4

const MAX_CLIENT_TOOL_ROUNDS = 4

const NARRATE_NOW: Anthropic.TextBlockParam = {
  type: 'text',
  text: 'Ya has actuado sobre la página varias veces seguidas. No pidas más acciones: explica ahora al alumno, con palabras, lo que has medido.',
}

const TURN_MAX_TOKENS = 1500

type ToolUse = Anthropic.ToolUseBlockParam

function toMessageParams(messages: readonly TutorMessage[]): Anthropic.MessageParam[] {
  return messages.map(message => {
    if (message.role === 'assistant') {
      return {
        role: 'assistant',
        content: message.content.map(part =>
          part.type === 'text'
            ? { type: 'text', text: part.text }
            : { type: 'tool_use', id: part.id, name: part.name, input: toModelInput(part.name, part.input) },
        ),
      }
    }

    return {
      role: 'user',
      content: message.content.map(part =>
        part.type === 'text'
          ? { type: 'text', text: part.text }
          : { type: 'tool_result', tool_use_id: part.toolUseId, content: part.content, is_error: part.isError },
      ),
    }
  })
}

function toolUses(reply: ModelReply) {
  return reply.content.filter(block => block.type === 'tool_use')
}

function parseClientCall(use: ToolUse) {
  return ClientToolCallSchema.safeParse({ ...use, input: fromModelInput(use.name, use.input) })
}

function validClientCalls(uses: readonly ToolUse[]): ClientToolCall[] {
  return uses
    .filter(use => isClientTool(use.name))
    .map(parseClientCall)
    .filter(result => result.success)
    .map(result => result.data)
}

function rejection(use: ToolUse) {
  const parsed = parseClientCall(use)

  return parsed.success ? 'Llamada no válida.' : z.prettifyError(parsed.error)
}

function toolResults(uses: readonly ToolUse[]): Anthropic.ToolResultBlockParam[] {
  return uses.map(use => {
    if (!isServerTool(use.name)) {
      return { type: 'tool_result', tool_use_id: use.id, content: rejection(use), is_error: true }
    }

    const { content, isError } = runServerTool(use.name, use.input)

    return { type: 'tool_result', tool_use_id: use.id, content, is_error: isError }
  })
}

function endingOf(reply: ModelReply, uses: readonly ToolUse[]) {
  if (reply.stopReason === 'refusal') return 'refusal'

  if (reply.stopReason === 'max_tokens') return 'max_tokens'

  if (uses.length === 0) return 'end_turn'

  return undefined
}

type TurnState = Omit<ModelRequest, 'purpose' | 'maxTokens'> & {
  readonly model: ModelPort
}

async function* serverToolLoop(state: TurnState, iterationsLeft: number): AsyncGenerator<TurnEvent> {
  if (iterationsLeft === 0) {
    yield { type: 'done', reason: 'max_iterations' }

    return
  }

  const { model, ...request } = state

  request.signal.throwIfAborted()

  let reply: ModelReply | undefined

  for await (const chunk of model.stream({ ...request, purpose: 'turn', maxTokens: TURN_MAX_TOKENS })) {
    if (chunk.type === 'text') yield { type: 'text-delta', text: chunk.text }
    else reply = chunk.reply
  }

  if (!reply) throw new Error('Model stream ended without a reply')

  const uses = toolUses(reply)
  const ending = endingOf(reply, uses)

  if (ending) {
    yield { type: 'done', reason: ending }

    return
  }

  const calls = validClientCalls(uses)

  if (calls.length > 0) {
    yield { type: 'tool-calls', calls }

    return
  }

  request.messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: toolResults(uses) })
  yield* serverToolLoop(state, iterationsLeft - 1)
}

function clientRoundsSinceStudentSpoke(messages: readonly TutorMessage[]) {
  const studentSpoke = messages.findLastIndex(
    message => message.role === 'user' && message.content.some(part => part.type === 'text'),
  )

  return messages.slice(studentSpoke + 1).filter(message => message.role === 'assistant').length
}

export function turnCallBounds(request: TurnRequest): CallBound[] {
  const messages = withoutRejectedTurns(request.messages)

  const inputChars = JSON.stringify([
    systemBlocks(request.context, request.profile, request.locale),
    TUTOR_TOOLS,
    toMessageParams(messages),
  ]).length

  const tutorCalls = Array.from({ length: MAX_SERVER_TOOL_ITERATIONS }, (_call, iteration) => ({
    inputChars,
    growthTokens: iteration * TURN_MAX_TOKENS,
    maxOutputTokens: TURN_MAX_TOKENS,
  }))

  return [...scopeCallBounds(messages), ...tutorCalls]
}

export async function* runTutorTurn(
  model: ModelPort,
  request: TurnRequest,
  signal: AbortSignal,
): AsyncGenerator<TurnEvent> {
  const messages = withoutRejectedTurns(request.messages)
  const mustNarrate = clientRoundsSinceStudentSpoke(messages) >= MAX_CLIENT_TOOL_ROUNDS
  const system = systemBlocks(request.context, request.profile, request.locale)

  const state = {
    model,
    system: mustNarrate ? [...system, NARRATE_NOW] : system,
    tools: mustNarrate ? SERVER_TOOL_DEFINITIONS : TUTOR_TOOLS,
    messages: toMessageParams(messages),
    signal,
  }

  try {
    signal.throwIfAborted()

    if ((await checkScope(model, messages, signal)) === 'off_topic') {
      yield { type: 'text-delta', text: OFF_TOPIC_REPLY[request.locale] }
      yield { type: 'done', reason: 'off_topic' }

      return
    }

    yield* serverToolLoop(state, MAX_SERVER_TOOL_ITERATIONS)
  } catch (error) {
    if (signal.aborted) return

    yield { type: 'error', code: modelErrorCode(error) }
  }
}
