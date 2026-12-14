import { describe, expect, it } from 'vitest'

import { formatQuantity } from '#/lib/format.ts'

describe('formatQuantity', () => {
  it('GIVEN an everyday value in Spanish, WHEN formatted, THEN it uses a decimal comma', () => {
    expect(formatQuantity(9.8203, 3, 'es')).toBe('9,82')
  })

  it('GIVEN an everyday value in English, WHEN formatted, THEN it uses a decimal point', () => {
    expect(formatQuantity(9.8203, 3, 'en')).toBe('9.82')
  })

  it('GIVEN a tiny force, WHEN formatted, THEN it uses scientific notation with superscripts', () => {
    expect(formatQuantity(2.8e-7, 3, 'es')).toBe('2,8 × 10⁻⁷')
    expect(formatQuantity(2.8e-7, 3, 'en')).toBe('2.8 × 10⁻⁷')
  })

  it('GIVEN a huge mass, WHEN formatted, THEN it keeps three significant digits', () => {
    expect(formatQuantity(5.9722e24, 3, 'es')).toBe('5,97 × 10²⁴')
    expect(formatQuantity(5.9722e24, 3, 'en')).toBe('5.97 × 10²⁴')
  })
})
