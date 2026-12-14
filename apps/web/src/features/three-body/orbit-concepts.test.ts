import { ORBITS, orbitBySlug } from '@gravitum/physics/orbits'
import { describe, expect, it } from 'vitest'

import {
  angularMomentum,
  energyFigures,
  halfLapFigures,
  ORBIT_CONCEPTS,
  periodFigures,
  startFigures,
  triangleFigures,
} from '#/features/three-body/orbit-concepts.ts'

const COLLINEAR_SLUGS = ORBITS.filter(orbit => orbit.collinearVelocity !== undefined).map(({ slug }) => slug)

describe.each(ORBITS)('$slug', orbit => {
  it('GIVEN its initial table, WHEN the velocities are added, THEN the total momentum is zero', () => {
    const { momentum } = startFigures(orbit)

    expect(momentum).toEqual({ x: 0, y: 0 })
  })

  it('GIVEN its initial table, WHEN the energy is split, THEN it is negative and bound', () => {
    const { total } = energyFigures(orbit)

    expect(total).toBeLessThan(0)
  })

  it('GIVEN its concepts, WHEN they are listed, THEN there are two to four of them without repeats', () => {
    const concepts = ORBIT_CONCEPTS[orbit.slug]

    expect(concepts.length).toBeGreaterThanOrEqual(2)
    expect(concepts.length).toBeLessThanOrEqual(4)
    expect(new Set(concepts).size).toBe(concepts.length)
  })
})

describe.each(COLLINEAR_SLUGS)('%s', slug => {
  const orbit = orbitBySlug(slug)

  it('GIVEN a start along the x axis, WHEN the angular momentum is added, THEN the whole has no net spin', () => {
    expect(angularMomentum(orbit)).toBe(0)
  })

  it('GIVEN half a period, WHEN the bodies are located, THEN body 3 is back at the centre and bodies 1 and 2 sit opposite each other', () => {
    const { centreDistance, oppositeGap, outerDistance } = halfLapFigures(orbit)

    expect(centreDistance).toBeLessThan(0.01)
    expect(oppositeGap).toBeLessThan(0.01)
    expect(outerDistance).toBeGreaterThan(0.5)
  })
})

describe('lagrange', () => {
  const lagrange = orbitBySlug('lagrange')

  it('GIVEN the equilateral triangle, WHEN the two neighbours pull on one body, THEN their resultant is the centripetal force of its circle', () => {
    const { pull, needed } = triangleFigures(lagrange)

    expect(pull).toBeCloseTo(needed, 12)
  })

  it('GIVEN a rigid rotation, WHEN one lap is timed at the angular velocity, THEN it lasts one period', () => {
    expect((2 * Math.PI) / triangleFigures(lagrange).omega).toBeCloseTo(lagrange.period, 12)
  })

  it('GIVEN the rotating triangle, WHEN it spins, THEN the angular momentum is not zero', () => {
    expect(angularMomentum(lagrange)).toBeCloseTo(3 ** 0.75, 12)
  })
})

describe('periodFigures', () => {
  it('GIVEN the six periods, WHEN compared with the figure eight, THEN only Butterfly I is about the same', () => {
    const similar = ORBITS.filter(orbit => periodFigures(orbit).similar).map(({ slug }) => slug)

    expect(similar).toEqual(['figure-eight', 'butterfly-i'])
  })
})
