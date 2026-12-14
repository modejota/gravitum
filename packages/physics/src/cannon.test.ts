import { describe, expect, it } from 'vitest'

import { farthestDistance, fireCannon, HORIZON, MOUNTAIN_TOP, PLANET_RADIUS } from '#/cannon.ts'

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

  it('GIVEN a shot just below escape speed, WHEN fired, THEN it leaves the horizon bound to come back', () => {
    const shot = fireCannon(1.38)

    expect(shot.outcome).toBe('returns')
    expect(farthestDistance(1.38)).toBeGreaterThan(HORIZON)
  })

  it('GIVEN a shot above escape speed, WHEN fired, THEN it escapes and never comes back', () => {
    const shot = fireCannon(1.6)

    expect(shot.outcome).toBe('escapes')
    expect(farthestDistance(1.6)).toBe(Number.POSITIVE_INFINITY)
  })

  it('GIVEN an elliptical orbit, WHEN measuring its farthest point, THEN the simulated path reaches it', () => {
    const shot = fireCannon(1.15)
    const farthest = Math.max(...shot.path.map(point => Math.hypot(point.x, point.y)))

    expect(shot.outcome).toBe('orbits')
    expect(farthest).toBeCloseTo(farthestDistance(1.15), 2)
  })
})
