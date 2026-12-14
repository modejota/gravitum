import { describe, expect, it } from 'vitest'

import { isKonami, KONAMI_CODE, recordKey } from '#/features/shell/konami.ts'

function typed(keys: readonly string[]) {
  return keys.reduce<readonly string[]>(recordKey, [])
}

describe('Konami code', () => {
  it('GIVEN the full sequence, WHEN pressed in order, THEN it completes the code', () => {
    expect(isKonami(typed(KONAMI_CODE))).toBe(true)
  })

  it('GIVEN caps lock, WHEN B and A are capitals, THEN it still completes the code', () => {
    expect(isKonami(typed([...KONAMI_CODE.slice(0, 8), 'B', 'A']))).toBe(true)
  })

  it('GIVEN stray presses before the sequence, WHEN the code follows, THEN it still completes', () => {
    expect(isKonami(typed(['ArrowUp', 'x', 'ArrowUp', ...KONAMI_CODE]))).toBe(true)
  })

  it('GIVEN a wrong key inside the sequence, WHEN the rest follows, THEN it does not complete', () => {
    expect(isKonami(typed([...KONAMI_CODE.slice(0, 3), 'x', ...KONAMI_CODE.slice(3)]))).toBe(false)
  })
})
