import { ORBITS, orbitBySlug, type OrbitSlug } from '@gravitum/physics/orbits'
import { traceOrbit } from '@gravitum/physics/three-body'
import { describe, expect, it } from 'vitest'

import {
  angularMomentum,
  energyFigures,
  halfLapFigures,
  ORBIT_CONCEPTS,
  periodAfterDoublingDistances,
  periodFigures,
  startFigures,
  triangleFigures,
} from '#/features/three-body/orbit-concepts.ts'

const COLLINEAR_SLUGS = ORBITS.map(({ slug }) => slug).filter(slug => slug !== 'lagrange')

describe.each(ORBITS)('$slug', orbit => {
  it('GIVEN its initial table, WHEN the velocities are added, THEN the total momentum is zero', () => {
    const { momentum } = startFigures(orbit)

    expect(momentum).toEqual({ x: 0, y: 0 })
  })

  it('GIVEN its initial table, WHEN the energy is split, THEN it is negative and bound', () => {
    const { total, kinetic, potential } = energyFigures(orbit)

    expect(total).toBeLessThan(0)
    expect(kinetic + potential).toBeCloseTo(total, 12)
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

  it('GIVEN doubled distances, WHEN Kepler scaling is applied, THEN the period multiplies by 2 to the 3/2', () => {
    expect(periodAfterDoublingDistances(lagrange) / lagrange.period).toBeCloseTo(2.8284, 4)
  })
})

describe('choreographies', () => {
  it.each(['lagrange', 'figure-eight'] as const satisfies readonly OrbitSlug[])(
    'GIVEN %s, WHEN a body is shifted by a third of the period, THEN it lands on the position of another body',
    slug => {
      const { period, initial } = orbitBySlug(slug)
      const { positions } = traceOrbit(initial, period)
      const samples = positions.length / 6 - 1
      const third = samples / 3

      const at = (sample: number, body: number) => [
        positions[(sample % samples) * 6 + body * 2] ?? 0,
        positions[(sample % samples) * 6 + body * 2 + 1] ?? 0,
      ]

      const gap = Math.max(
        ...Array.from({ length: samples }, (_, sample) => {
          const [x = 0, y = 0] = at(sample, 1)

          const [shiftedX = 0, shiftedY = 0] = at(sample + third, 0)

          return Math.hypot(x - shiftedX, y - shiftedY)
        }),
      )

      expect(gap).toBeLessThan(5e-3)
    },
  )
})

describe('periodFigures', () => {
  it('GIVEN the six periods, WHEN compared with the figure eight, THEN only Butterfly I is about the same', () => {
    const similar = ORBITS.filter(orbit => periodFigures(orbit).similar).map(({ slug }) => slug)

    expect(similar).toEqual(['figure-eight', 'butterfly-i'])
  })
})
