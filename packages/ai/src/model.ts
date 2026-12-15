import Anthropic from '@anthropic-ai/sdk'

export type AiConfig = {
  readonly baseUrl?: string | undefined
  readonly apiKey?: string | undefined
  readonly model: string
  readonly scopeModel: string
}

type ProviderProfile = 'anthropic' | 'local'

export type ModelPurpose = 'scope' | 'turn' | 'classify'

export type ModelRequest = {
  readonly purpose: ModelPurpose
  readonly system: Anthropic.TextBlockParam[]
  readonly messages: Anthropic.MessageParam[]
  readonly tools: Anthropic.Tool[]
  readonly maxTokens: number
  readonly signal: AbortSignal
}

export type CallBound = {
  readonly inputChars: number
  readonly growthTokens: number
  readonly maxOutputTokens: number
}

export type TokenUsage = { readonly inputTokens: number; readonly outputTokens: number }

export type ModelReply = {
  readonly model: string
  readonly stopReason: string | null
  readonly content: Array<Anthropic.TextBlockParam | Anthropic.ToolUseBlockParam>
  readonly usage: TokenUsage
}

export type ModelChunk =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'reply'; readonly reply: ModelReply }

export type ModelStream = AsyncIterable<ModelChunk>

export type ModelPort = {
  stream(request: ModelRequest): ModelStream
}

const LOCAL_API_KEY = 'local'

function providerProfile(config: Pick<AiConfig, 'baseUrl'>): ProviderProfile {
  return config.baseUrl === undefined ? 'anthropic' : 'local'
}

export function isModelConfigured(config: Pick<AiConfig, 'baseUrl' | 'apiKey'>) {
  return config.baseUrl !== undefined || config.apiKey !== undefined
}

export function createModelClient(config: Pick<AiConfig, 'baseUrl' | 'apiKey'>) {
  const local = providerProfile(config) === 'local'

  return new Anthropic({
    baseURL: config.baseUrl ?? null,
    apiKey: config.apiKey ?? (local ? LOCAL_API_KEY : null),
  })
}

export function createConfiguredModel(config: AiConfig): ModelPort | undefined {
  return isModelConfigured(config) ? createModelPort(createModelClient(config), config) : undefined
}

function localParams(model: string, request: ModelRequest) {
  return {
    model,
    max_tokens: request.maxTokens,
    system: request.system,
    messages: request.messages,
    tools: request.tools,
    tool_choice: { type: 'auto' },
  } satisfies Anthropic.MessageCreateParamsNonStreaming
}

function anthropicParams(model: string, request: ModelRequest) {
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
  readonly model?: string | undefined
  readonly stop_reason: string | null
  readonly content: ReadonlyArray<Anthropic.ContentBlock | Anthropic.Beta.BetaContentBlock>
  readonly usage: {
    readonly input_tokens: number
    readonly output_tokens: number
    readonly cache_creation_input_tokens?: number | null
    readonly cache_read_input_tokens?: number | null
  }
}

type ProviderStream = AsyncIterable<RawStreamEvent> & { finalMessage(): Promise<RawMessage> }

function toReply(message: RawMessage, fallbackModel: string): ModelReply {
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

  return {
    model: message.model ?? fallbackModel,
    stopReason: message.stop_reason,
    content,
    usage: { inputTokens, outputTokens: usage.output_tokens },
  }
}

function modelFor(config: Pick<AiConfig, 'model' | 'scopeModel'>, purpose: ModelPurpose) {
  return purpose === 'scope' ? config.scopeModel : config.model
}

async function* streamChunks(stream: ProviderStream, fallbackModel: string): AsyncGenerator<ModelChunk> {
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield { type: 'text', text: event.delta.text }
    }
  }

  yield { type: 'reply', reply: toReply(await stream.finalMessage(), fallbackModel) }
}

export async function collectReply(stream: ModelStream): Promise<ModelReply> {
  let reply: ModelReply | undefined

  for await (const chunk of stream) {
    if (chunk.type === 'reply') reply = chunk.reply
  }

  if (!reply) throw new Error('Model stream ended without a reply')

  return reply
}

export function createModelPort(
  client: Anthropic,
  config: Pick<AiConfig, 'baseUrl' | 'model' | 'scopeModel'>,
): ModelPort {
  if (providerProfile(config) === 'local') {
    return {
      stream(request) {
        const selected = modelFor(config, request.purpose)
        const stream = client.messages.stream(localParams(selected, request), { signal: request.signal })

        return streamChunks(stream, selected)
      },
    }
  }

  return {
    stream(request) {
      const selected = modelFor(config, request.purpose)
      const stream = client.beta.messages.stream(anthropicParams(selected, request), { signal: request.signal })

      return streamChunks(stream, selected)
    },
  }
}
