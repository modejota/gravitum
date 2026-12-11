import { describe, expect, it } from 'vitest'

import { fireCannon, MOUNTAIN_TOP, PLANET_RADIUS } from '#/cannon.ts'

describe('fireCannon', () => {
  it('GIVEN half the circular speed, WHEN fired, THEN the ball lands on the planet', () => {
    const shot = fireCannon(0.5)
    const landing = shot.path.at(-1)

    expect(shot.outcome).toBe('lands')
    expect(Math.hypot(landing?.x ?? 0, landing?.y ?? 0)).toBeCloseTo(PLANET_RADIUS)
  })

  it('GIVEN exactly the circular speed, WHEN fired, THEN the ball circles the planet at the height of the mountain', () => {
    const shot = fireCannon(1)
    const radii = shot.path.map(point => Math.hypot(point.x, point.y))

    expect(shot.outcome).toBe('orbits')
    expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(1e-3 * MOUNTAIN_TOP)
  })

  it('GIVEN faster shots, WHEN fired below circular speed, THEN each lands farther around the planet', () => {
    const reach = [0.5, 0.7, 0.85].map(ratio => {
      const landing = fireCannon(ratio).path.at(-1) ?? { x: 0, y: 0 }

      return Math.acos(landing.y / PLANET_RADIUS)
    })

    expect(reach).toEqual(reach.toSorted((a, b) => a - b))
  })
})
