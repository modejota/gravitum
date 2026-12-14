import type { Locale } from '@gravitum/contracts/locale'
import {
  assistantMessage,
  LearnerProfileSchema,
  SealSchema,
  TutorMessageSchema,
  type ClientToolCall,
  type ConceptId,
  type LearnerProfile,
  type Misconception,
  type PageContext,
  type TurnEvent,
  type TurnRequest,
  type TutorError,
  type TutorMessage,
  type TutorQuota,
  type TutorStatus as ServerStatus,
} from '@gravitum/contracts/tutor'
import { z } from 'zod'

import {
  ConversationRecordSchema,
  titleOf,
  type ConversationHistory,
  type ConversationOrigin,
  type ConversationRecord,
} from '#/features/tutor/conversation-history.ts'
import { TutorRequestError } from '#/features/tutor/turn-stream.ts'
import { readJsonStorage, writeStorage } from '#/lib/safe-storage.ts'

export type ToolResultPart = Extract<TutorMessage, { role: 'user' }>['content'][number]

export type TutorStatus =
  | { readonly kind: 'idle' }
  | { readonly kind: 'thinking' }
  | { readonly kind: 'acting' }
  | { readonly kind: 'failed'; readonly error: TutorError }

export type TutorSnapshot = {
  readonly messages: readonly TutorMessage[]
  readonly seal: string | undefined
  readonly draft: string
  readonly status: TutorStatus
  readonly mastery: LearnerProfile['mastery']
  readonly misconceptions: LearnerProfile['misconceptions']
  readonly ai: ServerStatus['ai'] | undefined
  readonly quota: QuotaUsage | undefined
  readonly history: readonly ConversationRecord[]
}

export type QuotaUsage = Pick<TutorQuota, 'limit' | 'used'> & { readonly renewsAt: Date | undefined }

function quotaUsage({ limit, used, resetsAt }: TutorQuota): QuotaUsage {
  return { limit, used, renewsAt: resetsAt ? new Date(resetsAt) : undefined }
}

export type TutorPorts = {
  readonly streamTurn: (request: TurnRequest, signal: AbortSignal) => AsyncIterable<TurnEvent>
  readonly runTools: (calls: readonly ClientToolCall[]) => Promise<ToolResultPart[]>
  readonly pageContext: () => PageContext
  readonly locale: () => Locale
  readonly fetchStatus: () => Promise<ServerStatus>
  readonly storage: Pick<Storage, 'getItem' | 'setItem'> | undefined
  readonly history: ConversationHistory | undefined
}

export const MAX_TOOL_ROUNDS = 5

const STORAGE_KEY = 'gravitum:tutor'

const MASTERY_STEP = { correct: 0.25, wrong: -0.15 } as const

const SavedSessionSchema = z.object({
  messages: z.array(TutorMessageSchema),
  seal: SealSchema.optional(),
  origin: ConversationRecordSchema.pick({ id: true, startedOn: true, locale: true, createdAt: true }).optional(),
  detached: z.number().int().nonnegative().default(0),
  mastery: LearnerProfileSchema.shape.mastery,
  misconceptions: LearnerProfileSchema.shape.misconceptions,
})

const EMPTY: TutorSnapshot = {
  messages: [],
  seal: undefined,
  draft: '',
  status: { kind: 'idle' },
  mastery: {},
  misconceptions: {},
  ai: undefined,
  quota: undefined,
  history: [],
}

const FAILED: TutorError = { error: 'failed' }

function withStudentText(messages: readonly TutorMessage[], text: string): TutorMessage[] {
  const last = messages.at(-1)
  const part = { type: 'text' as const, text }

  if (last?.role !== 'user') return [...messages, { role: 'user', content: [part] }]

  return [...messages.slice(0, -1), { role: 'user', content: [...last.content, part] }]
}

export class TutorSession {
  readonly #ports: TutorPorts
  readonly #listeners = new Set<() => void>()
  #snapshot = EMPTY
  #controller: AbortController | undefined
  #restored = false
  #origin: ConversationOrigin | undefined
  #savedMessages: readonly TutorMessage[] = []
  #detached = 0

  constructor(ports: TutorPorts) {
    this.#ports = ports
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  snapshot = () => this.#snapshot

  serverSnapshot = () => EMPTY

  get busy() {
    return this.#snapshot.status.kind === 'thinking' || this.#snapshot.status.kind === 'acting'
  }

  restore() {
    if (this.#restored) return

    this.#restored = true

    const saved = readJsonStorage(this.#ports.storage, STORAGE_KEY, input => SavedSessionSchema.safeParse(input))

    if (saved) {
      const { origin, detached, ...snapshot } = saved

      this.#origin = origin
      this.#detached = detached
      this.#savedMessages = snapshot.messages
      this.#update(snapshot)
    }

    void this.refreshStatus()
  }

  async ask(text: string) {
    const question = text.trim()

    if (!question || this.busy) return

    this.#controller = new AbortController()
    this.#update({ messages: withStudentText(this.#snapshot.messages, question), status: { kind: 'thinking' } })

    try {
      await this.#converse(this.#controller.signal, MAX_TOOL_ROUNDS)
      this.#update({ status: { kind: 'idle' } })
    } catch (error) {
      this.#fail(error)
    } finally {
      this.#update({ draft: '' })
      await this.refreshStatus()
    }
  }

  stop() {
    this.#controller?.abort()
  }

  reset() {
    this.stop()
    this.#origin = undefined
    this.#detached = 0
    this.#update({ messages: [], seal: undefined, draft: '', status: { kind: 'idle' } })
  }

  async loadHistory() {
    const history = await this.#ports.history?.list().catch(() => [])

    this.#update({ history: history ?? [] })
  }

  reopen(record: ConversationRecord) {
    this.stop()
    this.#origin = record
    this.#detached = 0
    this.#savedMessages = record.messages
    this.#update({ messages: record.messages, seal: record.seal, draft: '', status: { kind: 'idle' } })
  }

  async forget(id: string) {
    await this.#discard(id)

    if (this.#origin?.id === id) this.reset()

    await this.loadHistory()
  }

  recordAnswer(concept: ConceptId, correct: boolean, misconception?: Misconception) {
    const current = this.#snapshot.mastery[concept] ?? 0
    const next = Math.min(1, Math.max(0, current + (correct ? MASTERY_STEP.correct : MASTERY_STEP.wrong)))
    const known = this.#snapshot.misconceptions[concept] ?? []
    const labels = correct ? [] : misconception && !known.includes(misconception) ? [...known, misconception] : known

    this.#update({
      mastery: { ...this.#snapshot.mastery, [concept]: next },
      misconceptions: { ...this.#snapshot.misconceptions, [concept]: labels },
    })
  }

  async refreshStatus() {
    const status = await this.#ports.fetchStatus().catch(() => undefined)

    this.#update({ ai: status?.ai, quota: status?.quota ? quotaUsage(status.quota) : undefined })
  }

  async #converse(signal: AbortSignal, roundsLeft: number): Promise<void> {
    const { seal, calls } = await this.#streamReply(signal)
    const reply = assistantMessage(this.#snapshot.draft, calls)

    if (reply) this.#update({ messages: [...this.#snapshot.messages, reply], seal, draft: '' })

    if (calls.length === 0) return

    this.#update({ status: { kind: 'acting' } })

    const results = await this.#ports.runTools(calls)

    this.#update({ messages: [...this.#snapshot.messages, { role: 'user', content: results }] })

    if (roundsLeft <= 1 || signal.aborted) return

    this.#update({ status: { kind: 'thinking' } })
    await this.#converse(signal, roundsLeft - 1)
  }

  async #streamReply(signal: AbortSignal) {
    const { messages, seal, mastery, misconceptions } = this.#snapshot

    const request: TurnRequest = {
      messages: messages.slice(this.#detached),
      seal,
      context: this.#ports.pageContext(),
      profile: { mastery, misconceptions },
      locale: this.#ports.locale(),
    }

    let replySeal: string | undefined
    let calls: readonly ClientToolCall[] = []

    for await (const event of this.#ports.streamTurn(request, signal)) {
      switch (event.type) {
        case 'text-delta':
          this.#update({ draft: this.#snapshot.draft + event.text })
          break
        case 'seal':
          replySeal = event.seal
          break
        case 'tool-calls':
          calls = event.calls
          break
        case 'done':
          break
        case 'error':
          throw new TutorRequestError({ error: event.code })
      }
    }

    return { seal: replySeal, calls }
  }

  #fail(error: unknown) {
    if (this.#controller?.signal.aborted) {
      this.#update({ status: { kind: 'idle' } })

      return
    }

    const failure = error instanceof TutorRequestError ? error.failure : FAILED

    if (failure.error === 'tampered') this.#detachFromSealedHistory()

    this.#update({ status: { kind: 'failed', error: failure } })
  }

  #detachFromSealedHistory() {
    const { messages } = this.#snapshot
    const sealedEnd = messages.findLastIndex(message => message.role === 'assistant') + 1

    const unanswered = messages
      .slice(sealedEnd)
      .filter(message => message.role === 'user')
      .map((message): TutorMessage => ({ role: 'user', content: message.content.filter(part => part.type === 'text') }))
      .filter(message => message.content.length > 0)

    this.#origin = undefined
    this.#detached = sealedEnd
    this.#update({ messages: [...messages.slice(0, sealedEnd), ...unanswered], seal: undefined })
  }

  #update(change: Partial<TutorSnapshot>) {
    this.#snapshot = { ...this.#snapshot, ...change }

    for (const listener of this.#listeners) listener()

    if (
      this.#restored &&
      ('messages' in change || 'seal' in change || 'mastery' in change || 'misconceptions' in change)
    ) {
      const { messages, seal, mastery, misconceptions } = this.#snapshot

      this.#saveConversation()
      writeStorage(
        this.#ports.storage,
        STORAGE_KEY,
        JSON.stringify({ messages, seal, origin: this.#origin, detached: this.#detached, mastery, misconceptions }),
      )
    }
  }

  async #discard(id: string) {
    try {
      await this.#ports.history?.remove(id)
    } catch {
      return
    }
  }

  #saveConversation() {
    const { messages: shown, seal } = this.#snapshot
    const messages = shown.slice(this.#detached)

    if (messages.length === 0 || shown === this.#savedMessages) return

    this.#savedMessages = shown
    this.#origin ??= {
      id: crypto.randomUUID(),
      startedOn: this.#ports.pageContext(),
      locale: this.#ports.locale(),
      createdAt: Date.now(),
    }

    void this.#ports.history
      ?.save({ ...this.#origin, title: titleOf(messages), updatedAt: Date.now(), messages: [...messages], seal })
      .catch(() => undefined)
  }
}
