import Anthropic from '@anthropic-ai/sdk'
import type { env } from '@gravitum/env/api'

export type AiConfig = Pick<typeof env, 'AI_BASE_URL' | 'AI_API_KEY' | 'AI_MODEL' | 'AI_SCOPE_MODEL'>

export type ProviderProfile = 'anthropic' | 'local'

export type ModelPurpose = 'scope' | 'turn' | 'classify'

export type ModelRequest = {
  readonly purpose: ModelPurpose
  readonly system: Anthropic.TextBlockParam[]
  readonly messages: Anthropic.MessageParam[]
  readonly tools: Anthropic.Tool[]
  readonly maxTokens: number
  readonly signal: AbortSignal
}

export type TokenUsage = { readonly inputTokens: number; readonly outputTokens: number }

export type ModelReply = {
  readonly stopReason: string | null
  readonly content: Array<Anthropic.TextBlockParam | Anthropic.ToolUseBlockParam>
  readonly usage: TokenUsage
}

export type ModelStream = {
  readonly text: AsyncIterable<string> | Iterable<string>
  reply(): Promise<ModelReply>
}

export type ModelPort = {
  stream(request: ModelRequest): ModelStream
}

const LOCAL_API_KEY = 'local'

export function providerProfile(config: Pick<AiConfig, 'AI_BASE_URL'>): ProviderProfile {
  return config.AI_BASE_URL === undefined ? 'anthropic' : 'local'
}

export function isModelConfigured(config: Pick<AiConfig, 'AI_BASE_URL' | 'AI_API_KEY'>) {
  return config.AI_BASE_URL !== undefined || config.AI_API_KEY !== undefined
}

export function createModelClient(config: Pick<AiConfig, 'AI_BASE_URL' | 'AI_API_KEY'>) {
  const local = providerProfile(config) === 'local'

  return new Anthropic({
    baseURL: config.AI_BASE_URL ?? null,
    apiKey: config.AI_API_KEY ?? (local ? LOCAL_API_KEY : null),
  })
}

export function localParams(model: string, request: ModelRequest) {
  return {
    model,
    max_tokens: request.maxTokens,
    system: request.system,
    messages: request.messages,
    tools: request.tools,
    tool_choice: { type: 'auto' },
  } satisfies Anthropic.MessageCreateParamsNonStreaming
}

export function anthropicParams(model: string, request: ModelRequest) {
  return {
    ...localParams(model, request),
    output_config: { effort: 'low' },
    cache_control: { type: 'ephemeral' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  } satisfies Anthropic.Beta.Messages.MessageCreateParamsNonStreaming
}

type RawStreamEvent = Anthropic.RawMessageStreamEvent | Anthropic.Beta.BetaRawMessageStreamEvent

type RawMessage = {
  readonly stop_reason: string | null
  readonly content: ReadonlyArray<Anthropic.ContentBlock | Anthropic.Beta.BetaContentBlock>
  readonly usage: {
    readonly input_tokens: number
    readonly output_tokens: number
    readonly cache_creation_input_tokens?: number | null
    readonly cache_read_input_tokens?: number | null
  }
}

function toReply(message: RawMessage): ModelReply {
  const content = message.content.flatMap((block): ModelReply['content'] => {
    if (block.type === 'text') return [{ type: 'text', text: block.text }]

    if (block.type === 'tool_use') {
      return [{ type: 'tool_use', id: block.id, name: block.name, input: block.input }]
    }

    return []
  })

  const { usage } = message

  const inputTokens =
    usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0)

  return { stopReason: message.stop_reason, content, usage: { inputTokens, outputTokens: usage.output_tokens } }
}

export function modelFor(config: Pick<AiConfig, 'AI_MODEL' | 'AI_SCOPE_MODEL'>, purpose: ModelPurpose) {
  return purpose === 'scope' ? config.AI_SCOPE_MODEL : config.AI_MODEL
}

export function createModelPort(
  client: Anthropic,
  config: Pick<AiConfig, 'AI_BASE_URL' | 'AI_MODEL' | 'AI_SCOPE_MODEL'>,
): ModelPort {
  if (providerProfile(config) === 'local') {
    return {
      stream(request) {
        const stream = client.messages.stream(localParams(modelFor(config, request.purpose), request), {
          signal: request.signal,
        })

        return {
          text: textDeltas(stream),
          reply: async () => toReply(await stream.finalMessage()),
        }
      },
    }
  }

  return {
    stream(request) {
      const stream = client.beta.messages.stream(anthropicParams(modelFor(config, request.purpose), request), {
        signal: request.signal,
      })

      return {
        text: textDeltas(stream),
        reply: async () => toReply(await stream.finalMessage()),
      }
    },
  }
}

async function* textDeltas(events: AsyncIterable<RawStreamEvent>): AsyncGenerator<string> {
  for await (const event of events) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield event.delta.text
  }
}
