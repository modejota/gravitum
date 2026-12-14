import { describe, expect, it } from 'vitest'

import { newestFirst, titleOf } from '#/features/tutor/conversation-history.ts'

const record = (id: string, updatedAt: number) => ({
  id,
  title: 'Hola',
  startedOn: { page: 'home' },
  locale: 'es',
  createdAt: 1,
  updatedAt,
  messages: [{ role: 'user', content: [{ type: 'text', text: 'Hola' }] }],
})

describe('conversation history', () => {
  it('GIVEN stored data with a corrupt entry, WHEN listing, THEN only valid conversations remain, newest first', () => {
    const older = record('7f9c1b52-4c1e-4a5e-9a3f-1d2b3c4d5e6f', 1)
    const newer = record('0b2e4f60-8a1c-4d3e-b5f7-9a8b7c6d5e4f', 2)

    const listed = newestFirst([older, { ...newer, locale: 'xx' }, 'junk', newer])

    expect(listed.map(item => item.updatedAt)).toEqual([2, 1])
    expect(listed).toHaveLength(2)
  })

  it('GIVEN a long first question with line breaks, WHEN titling, THEN whitespace collapses and the title is capped', () => {
    const text = `Pregunta\n\n  larga ${'x'.repeat(200)}`

    const title = titleOf([{ role: 'user', content: [{ type: 'text', text }] }])

    expect(title.startsWith('Pregunta larga x')).toBe(true)
    expect(title).toHaveLength(80)
    expect(title.endsWith('…')).toBe(true)
  })
})
