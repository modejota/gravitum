import Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  anthropicParams,
  createModelClient,
  createModelPort,
  isModelConfigured,
  localParams,
  modelFor,
  providerProfile,
} from '#/model.ts'

const request = {
  purpose: 'turn' as const,
  system: [{ type: 'text' as const, text: 'sistema' }],
  messages: [{ role: 'user' as const, content: 'hola' }],
  tools: [],
  maxTokens: 100,
  signal: new AbortController().signal,
}

describe('providerProfile', () => {
  it('GIVEN no base URL, WHEN the profile is derived, THEN it is anthropic', () => {
    expect(providerProfile({ AI_BASE_URL: undefined })).toBe('anthropic')
  })

  it('GIVEN a base URL, WHEN the profile is derived, THEN it is local', () => {
    expect(providerProfile({ AI_BASE_URL: 'http://localhost:1234' })).toBe('local')
  })
})

describe('request params', () => {
  it('GIVEN the local profile, WHEN params are built, THEN Anthropic-only features are absent and tool_choice is auto', () => {
    const params = localParams('qwen', request)

    expect(params).toMatchObject({ model: 'qwen', max_tokens: 100, tool_choice: { type: 'auto' } })
    expect(params).not.toHaveProperty('output_config')
    expect(params).not.toHaveProperty('cache_control')
    expect(params).not.toHaveProperty('fallbacks')
    expect(params).not.toHaveProperty('betas')
    expect(params).not.toHaveProperty('thinking')
  })

  it('GIVEN the anthropic profile, WHEN params are built, THEN effort, caching and fallbacks are set without thinking', () => {
    const params = anthropicParams('claude-opus-5-5', request)

    expect(params).toMatchObject({
      output_config: { effort: 'low' },
      cache_control: { type: 'ephemeral' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      tool_choice: { type: 'auto' },
    })
    expect(params).not.toHaveProperty('thinking')
  })
})

describe('createModelClient', () => {
  it('GIVEN explicit settings, WHEN the client is created, THEN it uses them instead of the process environment', () => {
    const client = createModelClient({ AI_BASE_URL: 'http://localhost:1234', AI_API_KEY: undefined })

    expect(client.baseURL).toBe('http://localhost:1234')
    expect(client.apiKey).toBe('local')
  })

  it('GIVEN neither a URL nor a key, WHEN configuration is checked, THEN the model is not configured', () => {
    expect(isModelConfigured({ AI_BASE_URL: undefined, AI_API_KEY: undefined })).toBe(false)
    expect(isModelConfigured({ AI_BASE_URL: undefined, AI_API_KEY: 'sk' })).toBe(true)
  })
})

describe('modelFor', () => {
  const config = { AI_MODEL: 'claude-opus-5-5', AI_SCOPE_MODEL: 'claude-haiku-5-5' }

  it('GIVEN a scope guard call, WHEN the model is chosen, THEN the cheaper scope model is used', () => {
    expect(modelFor(config, 'scope')).toBe('claude-haiku-5-5')
  })

  it('GIVEN a tutor turn or a classification, WHEN the model is chosen, THEN the main model is used', () => {
    expect(modelFor(config, 'turn')).toBe('claude-opus-5-5')
    expect(modelFor(config, 'classify')).toBe('claude-opus-5-5')
  })
})

const STREAM = [
  [
    'message_start',
    {
      type: 'message_start',
      message: {
        id: 'm1',
        type: 'message',
        role: 'assistant',
        model: 'x',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 0, cache_creation_input_tokens: 5, cache_read_input_tokens: 3 },
      },
    },
  ],
  ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }],
  ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hola' } }],
  ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: ' mundo' } }],
  ['content_block_stop', { type: 'content_block_stop', index: 0 }],
  [
    'content_block_start',
    {
      type: 'content_block_start',
      index: 1,
      content_block: { type: 'thinking', thinking: '', signature: '' },
    },
  ],
  [
    'content_block_delta',
    { type: 'content_block_delta', index: 1, delta: { type: 'thinking_delta', thinking: 'pienso' } },
  ],
  ['content_block_stop', { type: 'content_block_stop', index: 1 }],
  [
    'content_block_start',
    {
      type: 'content_block_start',
      index: 2,
      content_block: { type: 'tool_use', id: 't1', name: 'set_lab', input: {} },
    },
  ],
  [
    'content_block_delta',
    { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: '{"speed":' } },
  ],
  [
    'content_block_delta',
    { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: '7}' } },
  ],
  ['content_block_stop', { type: 'content_block_stop', index: 2 }],
  [
    'message_delta',
    { type: 'message_delta', delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 7 } },
  ],
  ['message_stop', { type: 'message_stop' }],
] as const

const SentBodySchema = z.object({ model: z.string() })

type Sent = { readonly beta: string | null; readonly body: z.infer<typeof SentBodySchema> }

function providerReplying(events: ReadonlyArray<readonly [string, unknown]> = STREAM) {
  const sent: Sent[] = []

  const body = events.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join('')

  const client = new Anthropic({
    apiKey: 'test',
    baseURL: 'http://provider.test',
    fetch: async (_url, init) => {
      sent.push({
        beta: new Headers(init?.headers).get('anthropic-beta'),
        body: SentBodySchema.parse(await new Response(init?.body).json()),
      })

      return new Response(body, { headers: { 'content-type': 'text/event-stream' } })
    },
  })

  return { client, sent }
}

describe('createModelPort', () => {
  const models = { AI_MODEL: 'tutor-model', AI_SCOPE_MODEL: 'scope-model' }

  it.each([
    ['local', 'http://provider.test', null],
    ['anthropic', undefined, 'server-side-fallback-2026-07-01'],
  ] as const)(
    'GIVEN the %s profile, WHEN a reply streams, THEN it yields the text, the tool call without the thinking and the whole token bill',
    async (_profile, baseUrl, beta) => {
      const { client, sent } = providerReplying()
      const port = createModelPort(client, { ...models, AI_BASE_URL: baseUrl })

      const stream = port.stream({ ...request, purpose: 'scope' })
      const deltas: string[] = []

      for await (const delta of stream.text) deltas.push(delta)

      const reply = await stream.reply()

      expect(deltas).toEqual(['Hola', ' mundo'])
      expect(reply.stopReason).toBe('tool_use')
      expect(reply.content).toEqual([
        { type: 'text', text: 'Hola mundo' },
        { type: 'tool_use', id: 't1', name: 'set_lab', input: { speed: 7 } },
      ])
      expect(reply.usage).toEqual({ inputTokens: 18, outputTokens: 7 })
      expect(sent[0]?.beta).toBe(beta)
      expect(sent[0]?.body.model).toBe('scope-model')
    },
  )
})

describe('token bill without cache counters', () => {
  it('GIVEN a provider that reports no cache usage, WHEN a reply finishes, THEN the bill is the plain input and output tokens', async () => {
    const [[startName, start], ...rest] = STREAM
    const usage = { input_tokens: 10, output_tokens: 0 }
    const plain = [[startName, { ...start, message: { ...start.message, usage } }] as const, ...rest]

    const { client } = providerReplying(plain)

    const reply = await createModelPort(client, {
      AI_BASE_URL: 'http://provider.test',
      AI_MODEL: 'm',
      AI_SCOPE_MODEL: 's',
    })
      .stream(request)
      .reply()

    expect(reply.usage).toEqual({ inputTokens: 10, outputTokens: 7 })
  })
})
