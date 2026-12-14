import { assert, double, property } from 'fast-check'
import { describe, expect, it } from 'vitest'

import { gravitationalForce } from '#/gravitation.ts'

const mass = double({ min: 1, max: 1e30, noNaN: true })

const distance = double({ min: 1, max: 1e12, noNaN: true })

const factor = double({ min: 0.1, max: 100, noNaN: true })

const RUNS = { numRuns: 200, seed: 20_260_101 }

function relativeError(actual: number, expected: number) {
  return Math.abs(actual - expected) / Math.abs(expected)
}

describe('gravitationalForce properties', () => {
  it('GIVEN any two masses, WHEN they swap roles, THEN the force is the same (third law)', () => {
    assert(
      property(mass, mass, distance, (first, second, apart) => {
        const swapped = gravitationalForce(second, first, apart)

        expect(relativeError(gravitationalForce(first, second, apart), swapped)).toBeLessThan(1e-12)
      }),
      RUNS,
    )
  })

  it('GIVEN any distance, WHEN it is scaled by a factor, THEN the force scales by the inverse of its square', () => {
    assert(
      property(mass, mass, distance, factor, (first, second, apart, scale) => {
        const ratio = gravitationalForce(first, second, apart * scale) / gravitationalForce(first, second, apart)

        expect(relativeError(ratio, 1 / scale ** 2)).toBeLessThan(1e-12)
      }),
      RUNS,
    )
  })

  it('GIVEN any mass, WHEN it is scaled by a factor, THEN the force scales by the same factor', () => {
    assert(
      property(mass, mass, distance, factor, (first, second, apart, scale) => {
        const ratio = gravitationalForce(first * scale, second, apart) / gravitationalForce(first, second, apart)

        expect(relativeError(ratio, scale)).toBeLessThan(1e-12)
      }),
      RUNS,
    )
  })

  it('GIVEN positive masses and distance, WHEN the force is computed, THEN it is positive and finite', () => {
    assert(
      property(mass, mass, distance, (first, second, apart) => {
        const force = gravitationalForce(first, second, apart)

        expect(force).toBeGreaterThan(0)
        expect(Number.isFinite(force)).toBe(true)
      }),
      RUNS,
    )
  })
})
