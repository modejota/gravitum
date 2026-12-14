import { ReadableStream } from 'node:stream/web'

import type { TurnEvent, TurnRequest } from '@gravitum/contracts/tutor'
import { describe, expect, it } from 'vitest'

import type { ConversationHistory, ConversationRecord } from '#/features/tutor/conversation-history.ts'
import { TutorRequestError } from '#/features/tutor/turn-stream.ts'
import { TutorSession, type TutorPorts } from '#/features/tutor/tutor-session.ts'

const SEAL_A = `k1.${'a'.repeat(43)}`

const SEAL_B = `k1.${'b'.repeat(43)}`

const QUOTA = { limit: 1000, used: 10, resetsAt: null }

type ScriptedTurn = readonly TurnEvent[] | TutorRequestError

function isSavedString(value: string | TutorPorts['storage']): value is string {
  return typeof value === 'string'
}

function sessionWith(
  turns: readonly ScriptedTurn[],
  saved?: string | TutorPorts['storage'],
  history?: ConversationHistory,
) {
  const requests: TurnRequest[] = []
  const script = [...turns]

  const ports: TutorPorts = {
    streamTurn(request) {
      requests.push(structuredClone(request))

      const turn = script.shift()

      if (!turn) throw new Error('No scripted turn left')

      if (turn instanceof TutorRequestError) throw turn

      return ReadableStream.from(turn)
    },
    runTools: calls =>
      Promise.resolve(
        calls.map(call => ({
          type: 'tool_result',
          toolUseId: call.id,
          content: '{"shown":"chapter-4"}',
          isError: false,
        })),
      ),
    pageContext: () => ({ page: 'home' }),
    locale: () => 'en',
    fetchStatus: () => Promise.resolve({ ai: 'live', quota: QUOTA }),
    storage: isSavedString(saved) ? { getItem: () => saved, setItem: () => undefined } : saved,
    history,
  }

  return { session: new TutorSession(ports), requests }
}

describe('TutorSession', () => {
  it('GIVEN the tutor asks to operate the page, WHEN the student asks, THEN the tools run and the sealed conversation continues', async () => {
    const goTo = { id: 'c1', name: 'go_to_chapter', input: { chapterId: 'chapter-4' } } as const

    const { session, requests } = sessionWith([
      [
        { type: 'text-delta', text: 'Mira el cañón.' },
        { type: 'seal', seal: SEAL_A },
        { type: 'tool-calls', calls: [goTo] },
      ],
      [
        { type: 'text-delta', text: 'Ahí cae sin llegar.' },
        { type: 'seal', seal: SEAL_B },
        { type: 'done', reason: 'end_turn' },
      ],
    ])

    await session.ask('¿Qué es una órbita?')

    const { messages, seal, status, quota } = session.snapshot()
    expect(messages.map(message => message.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
    expect(requests[1]?.seal).toBe(SEAL_A)
    expect(requests[0]?.locale).toBe('en')
    expect(seal).toBe(SEAL_B)
    expect(status).toEqual({ kind: 'idle' })
    expect(quota).toEqual({ limit: 1000, used: 10, renewsAt: undefined })
  })

  it('GIVEN the server says the history was tampered with, WHEN the student asks, THEN the transcript stays, the seal goes and the saved record is kept', async () => {
    const stored = new Map<string, ConversationRecord>()

    const history: ConversationHistory = {
      list: () => Promise.resolve([...stored.values()]),
      save: record => Promise.resolve(void stored.set(record.id, record)),
      remove: id => Promise.resolve(void stored.delete(id)),
    }

    const tampered = new TutorRequestError({ error: 'tampered' })

    const { session, requests } = sessionWith(
      [
        [
          { type: 'text-delta', text: 'Una.' },
          { type: 'seal', seal: SEAL_A },
          { type: 'done', reason: 'end_turn' },
        ],
        tampered,
        [{ type: 'done', reason: 'end_turn' }],
      ],
      undefined,
      history,
    )

    session.restore()
    await session.ask('Primera')
    await session.ask('Segunda')

    expect(session.snapshot().messages.map(message => message.role)).toEqual(['user', 'assistant', 'user'])
    expect(session.snapshot().seal).toBeUndefined()
    expect(session.snapshot().status).toEqual({ kind: 'failed', error: tampered.failure })
    expect([...stored.values()].map(record => record.title).toSorted()).toEqual(['Primera', 'Segunda'])

    await session.ask('¿Sigues?')

    expect(requests[2]?.seal).toBeUndefined()
    expect(requests[2]?.messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Segunda' },
          { type: 'text', text: '¿Sigues?' },
        ],
      },
    ])
    expect(session.snapshot().messages).toHaveLength(3)
  })

  it('GIVEN a failed turn, WHEN the student asks again, THEN the new text joins the unanswered message', async () => {
    const { session, requests } = sessionWith([
      [{ type: 'error', code: 'overloaded' }],
      [{ type: 'done', reason: 'end_turn' }],
    ])

    await session.ask('Hola')
    await session.ask('¿Sigues ahí?')

    expect(requests[1]?.messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Hola' },
          { type: 'text', text: '¿Sigues ahí?' },
        ],
      },
    ])
  })

  it('GIVEN quiz answers, WHEN they are recorded, THEN mastery moves within zero and one and reaches the next turn', async () => {
    const { session, requests } = sessionWith([[{ type: 'done', reason: 'end_turn' }]])

    session.recordAnswer('orbit', true)
    session.recordAnswer('mass', false)
    await session.ask('¿Qué tal voy?')

    expect(requests[0]?.profile).toEqual({ mastery: { orbit: 0.25, mass: 0 }, misconceptions: { orbit: [], mass: [] } })
  })

  it('GIVEN a misconception tag, WHEN the concept is later answered correctly, THEN the tag is reported until then and cleared after', async () => {
    const { session, requests } = sessionWith([
      [{ type: 'done', reason: 'end_turn' }],
      [{ type: 'done', reason: 'end_turn' }],
    ])

    session.recordAnswer('mass', false, 'mass-weight-confusion')
    await session.ask('Primera')
    session.recordAnswer('mass', true)
    await session.ask('Segunda')

    expect(requests.map(request => request.profile.misconceptions)).toEqual([
      { mass: ['mass-weight-confusion'] },
      { mass: [] },
    ])
  })

  it('GIVEN a profile saved before the three-body concepts existed, WHEN restoring, THEN the old mastery loads and the new concepts stay unattempted', () => {
    const saved = JSON.stringify({ messages: [], mastery: { orbit: 0.5, kepler: 0.25 }, misconceptions: { orbit: [] } })
    const { session } = sessionWith([], saved)

    session.restore()

    expect(session.snapshot().mastery).toEqual({ orbit: 0.5, kepler: 0.25 })
    expect(session.snapshot().mastery.chaos).toBeUndefined()
  })

  it('GIVEN a conversation in progress, WHEN the student starts another and reopens the first, THEN both are in the history and the first continues sealed', async () => {
    const stored = new Map<string, ConversationRecord>()

    const history: ConversationHistory = {
      list: () => Promise.resolve([...stored.values()]),
      save: record => Promise.resolve(void stored.set(record.id, record)),
      remove: id => Promise.resolve(void stored.delete(id)),
    }

    const { session, requests } = sessionWith(
      [
        [
          { type: 'text-delta', text: 'Una.' },
          { type: 'seal', seal: SEAL_A },
          { type: 'done', reason: 'end_turn' },
        ],
        [
          { type: 'text-delta', text: 'Otra.' },
          { type: 'seal', seal: SEAL_B },
          { type: 'done', reason: 'end_turn' },
        ],
        [{ type: 'done', reason: 'end_turn' }],
      ],
      undefined,
      history,
    )

    session.restore()
    await session.ask('Primera pregunta')
    session.reset()
    await session.ask('Segunda pregunta')
    await session.loadHistory()

    const saved = session.snapshot().history
    expect(saved.map(record => record.title).toSorted()).toEqual(['Primera pregunta', 'Segunda pregunta'])

    const first = saved.find(record => record.title === 'Primera pregunta')

    if (!first) throw new Error('missing first conversation')

    session.reopen(first)
    await session.ask('Sigue')

    expect(requests[2]?.seal).toBe(SEAL_A)
    expect(requests[2]?.messages).toHaveLength(3)
    expect(stored.size).toBe(2)

    await session.forget(first.id)

    expect(session.snapshot().history.map(record => record.title)).toEqual(['Segunda pregunta'])
    expect(session.snapshot().messages).toEqual([])
  })

  it('GIVEN corrupt JSON in session storage, WHEN restored, THEN it degrades to a clean empty session without throwing', () => {
    const corrupt = {
      getItem: () => '{not-valid-json',
      setItem: () => undefined,
    }

    const { session } = sessionWith([], corrupt)

    expect(() => session.restore()).not.toThrow()
    expect(session.snapshot().messages).toEqual([])
  })

  it('GIVEN session storage that throws QuotaExceededError on write, WHEN a question is asked, THEN listeners still update and the turn finishes', async () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }

    const { session } = sessionWith(
      [
        [
          { type: 'text-delta', text: 'Funciona.' },
          { type: 'done', reason: 'end_turn' },
        ],
      ],
      full,
    )

    let notifications = 0

    session.subscribe(() => {
      notifications += 1
    })

    session.restore()
    await session.ask('¿Sigue funcionando?')

    expect(notifications).toBeGreaterThan(0)
    expect(session.snapshot().status).toEqual({ kind: 'idle' })
    expect(session.snapshot().messages).toHaveLength(2)
  })
})
