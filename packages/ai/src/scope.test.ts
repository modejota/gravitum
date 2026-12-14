import type { TutorMessage } from '@gravitum/contracts/tutor'
import { describe, expect, it } from 'vitest'

import { continuesToolRound } from '#/scope.ts'

const student = (text: string): TutorMessage => ({ role: 'user', content: [{ type: 'text', text }] })

const acting: TutorMessage = {
  role: 'assistant',
  content: [{ type: 'tool_use', id: 'c1', name: 'run_experiment', input: { labId: 'cannon-lab' } }],
}

const results: TutorMessage = {
  role: 'user',
  content: [{ type: 'tool_result', toolUseId: 'c1', content: '{"outcome":"lands"}', isError: false }],
}

type Case = readonly [string, readonly TutorMessage[], boolean]

const cases: readonly Case[] = [
  ['a first question', [student('¿Por qué cae?')], false],
  ['tool results after the tutor acted', [student('¿Por qué cae?'), acting, results], true],
  ['a new student message after the tutor replied', [student('Hola'), acting, results, student('¿Y ahora?')], false],
  [
    'blank text next to tool results',
    [student('Hola'), acting, { ...results, content: [...results.content, { type: 'text', text: '  ' }] }],
    true,
  ],
  ['no messages', [], false],
]

describe('continuesToolRound', () => {
  it.each(cases)('GIVEN %s, WHEN checking, THEN continuation is %s', (_scenario, messages, expected) => {
    expect(continuesToolRound(messages)).toBe(expected)
  })
})
