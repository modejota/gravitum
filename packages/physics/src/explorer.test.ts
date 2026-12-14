import { describe, expect, it } from 'vitest'

import {
  isCollision,
  matchingOrbit,
  PERIODIC_ENOUGH,
  RETURN_MAP,
  refineLaunch,
  scoutRow,
  tryLaunch,
  type LaunchVelocity,
} from '#/explorer.ts'
import { collinearStart, orbitBySlug } from '#/orbits.ts'
import { phaseSpaceDistance, traceOrbit } from '#/three-body.ts'

function finish(search: Generator<unknown, ReturnType<typeof tryLaunch>>) {
  let step = search.next()

  while (!step.done) step = search.next()

  return step.value
}

const SLOW_SEARCH_TIMEOUT = 30_000

describe('tryLaunch', () => {
  it('GIVEN the published figure-eight velocity, WHEN launched, THEN it comes back to its start after one period', () => {
    const eight = orbitBySlug('figure-eight')
    const velocity = eight.collinearVelocity

    expect(velocity).toBeDefined()

    if (!velocity) return

    const attempt = tryLaunch(velocity)

    expect(attempt.distance).toBeLessThan(PERIODIC_ENOUGH)
    expect(attempt.time % eight.period).toBeLessThan(0.01)
  })

  it('GIVEN a velocity off by a few thousandths, WHEN launched, THEN it misses its start clearly', () => {
    expect(tryLaunch({ x: 0.34, y: 0.54 }).distance).toBeGreaterThan(PERIODIC_ENOUGH)
  })
})

describe('tryLaunch against an independent integration', () => {
  const CLEAN_LAUNCHES: readonly LaunchVelocity[] = [
    { x: 0.0999, y: 0.5321 },
    { x: 0.34, y: 0.54 },
    { x: 0.3, y: 0.13 },
    { x: 0.46, y: 0.4 },
  ]

  const CRASHING_LAUNCHES: readonly LaunchVelocity[] = [
    { x: 0.05, y: 0.05 },
    { x: 0.2, y: 0.3 },
    { x: 0.6, y: 0.1 },
  ]

  it.each(CLEAN_LAUNCHES)(
    'GIVEN the launch %o, WHEN its best return is reported, THEN integrating to that time lands at that distance',
    velocity => {
      const attempt = tryLaunch(velocity)
      const initial = collinearStart(velocity.x, velocity.y)
      const { final } = traceOrbit(initial, attempt.time)

      expect(isCollision(attempt)).toBe(false)
      expect(attempt.time).toBeGreaterThan(0.5)
      expect(Math.abs(phaseSpaceDistance(final, initial) - attempt.distance)).toBeLessThan(
        Math.max(1e-3, attempt.distance * 0.05),
      )
    },
  )

  it.each(CRASHING_LAUNCHES)(
    'GIVEN the launch %o, WHEN two bodies nearly collide, THEN the attempt is flagged instead of trusted',
    velocity => {
      expect(isCollision(tryLaunch(velocity))).toBe(true)
    },
  )

  it('GIVEN a launch that never comes back, WHEN measured, THEN it is not mistaken for a closed orbit', () => {
    const attempt = tryLaunch({ x: 0.0999, y: 0.5321 })

    expect(attempt.distance).toBeGreaterThan(PERIODIC_ENOUGH)
  })
})

describe('refineLaunch', () => {
  it(
    'GIVEN a start near the figure eight, WHEN refined, THEN it closes and is recognised as the figure eight',
    () => {
      const found = finish(refineLaunch({ x: 0.34, y: 0.54 }))

      expect(found.distance).toBeLessThan(PERIODIC_ENOUGH)
      expect(matchingOrbit(found.velocity)).toBe('figure-eight')
    },
    SLOW_SEARCH_TIMEOUT,
  )
})

describe('scoutRow', () => {
  it('GIVEN a row of the return map, WHEN it is scouted, THEN every cell is a distance or a collision and the figure-eight basin is closer than a far corner', () => {
    const velocity = orbitBySlug('figure-eight').collinearVelocity

    expect(velocity).toBeDefined()

    if (!velocity) return

    const cells = RETURN_MAP.cells
    const row = Math.floor((velocity.y / RETURN_MAP.fastest) * cells)
    const column = Math.floor((velocity.x / RETURN_MAP.fastest) * cells)
    const scouted = scoutRow(row)

    expect(scouted).toHaveLength(cells)
    expect(scouted.every(value => value >= 0)).toBe(true)
    expect(scouted[column]).toBeLessThan(0.5)
  })
})
