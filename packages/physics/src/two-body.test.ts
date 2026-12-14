import { describe, expect, it } from 'vitest'

import { binaryWithIntruder, runBinary } from '#/two-body.ts'

describe('runBinary', () => {
  it('GIVEN an intruder with no mass, WHEN the pair runs for six laps, THEN it is the exact two-body orbit with a constant separation', () => {
    const run = runBinary(0, 6)

    expect(run.closestPair).toBeCloseTo(1, 4)
    expect(run.farthestPair).toBeCloseTo(1, 4)
  })

  it('GIVEN an intruder as heavy as the pair, WHEN the pair runs for six laps, THEN their separation swings widely', () => {
    const run = runBinary(1, 6)

    expect(run.farthestPair - run.closestPair).toBeGreaterThan(1)
  })

  it.each([0.1, 0.5, 1])(
    'GIVEN an intruder of mass %f, WHEN set up, THEN the whole system starts with no net momentum',
    mass => {
      const bodies = binaryWithIntruder(mass)
      const momentumX = bodies.reduce((sum, body) => sum + (body.mass ?? 1) * body.velocity.x, 0)
      const momentumY = bodies.reduce((sum, body) => sum + (body.mass ?? 1) * body.velocity.y, 0)

      expect(Math.hypot(momentumX, momentumY)).toBeLessThan(1e-12)
    },
  )
})
