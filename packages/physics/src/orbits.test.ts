import { describe, expect, it } from 'vitest'

import { divergenceAfterNudge, measureOrbit, orbitBySlug, ORBITS, type Orbit, type OrbitSlug } from '#/orbits.ts'
import { bodyX, bodyY, energy, sampleCount, traceOrbit } from '#/three-body.ts'

const PERTURBATION = 1e-6

const STABILITY_PERIODS = 6

describe.each(ORBITS)('$slug', orbit => {
  it('GIVEN its initial conditions, WHEN it runs for one period, THEN it returns to where it started', () => {
    expect(measureOrbit(orbit).closureError).toBeLessThan(5e-3)
  })

  it('GIVEN its initial conditions, WHEN it runs for one period, THEN the total energy is conserved', () => {
    const trace = traceOrbit(orbit.initial, orbit.period)

    expect(Math.abs(energy(trace.final) - energy(orbit.initial))).toBeLessThan(1e-10)
  })

  it(`GIVEN a start nudged by ${PERTURBATION}, WHEN both run for ${STABILITY_PERIODS} periods, THEN they drift apart only if it is unstable`, () => {
    expect(stabilityFrom(separationAfterNudge(orbit))).toBe(orbit.stability)
  })
})

function stabilityFrom(separation: number) {
  if (separation < 1e-3) return 'stable'

  if (separation > 1e-1) return 'unstable'

  return 'undecided'
}

function separationAfterNudge(orbit: Orbit) {
  return divergenceAfterNudge(orbit, PERTURBATION, STABILITY_PERIODS).separation.at(-1) ?? 0
}

describe('traceOrbit energies', () => {
  it('GIVEN the Lagrange triangle, WHEN its potential energy is sampled over a lap, THEN it never changes because the distances never change', () => {
    const lagrange = orbitBySlug('lagrange')
    const { potential } = traceOrbit(lagrange.initial, lagrange.period)

    expect(Math.max(...potential) - Math.min(...potential)).toBeLessThan(1e-6)
  })

  it('GIVEN the figure eight, WHEN kinetic and potential energy are measured independently, THEN they trade places while their sum stays at the initial energy', () => {
    const eight = orbitBySlug('figure-eight')
    const { kinetic, potential } = traceOrbit(eight.initial, eight.period)
    const total = energy(eight.initial)
    const drift = Math.max(...kinetic.map((value, sample) => Math.abs(value + (potential[sample] ?? 0) - total)))

    expect(Math.max(...potential) - Math.min(...potential)).toBeGreaterThan(0.1)
    expect(drift / Math.abs(total)).toBeLessThan(1e-8)
  })
})

function sumOfBodies(values: Float64Array, sample: number) {
  return (values[sample * 3] ?? 0) + (values[sample * 3 + 1] ?? 0) + (values[sample * 3 + 2] ?? 0)
}

describe('conserved quantities', () => {
  it.each(ORBITS)(
    'GIVEN $slug, WHEN it runs for a lap, THEN total momentum and angular momentum stay at their start',
    orbit => {
      const { momentumX, angularMomentum, samples } = traceOrbit(orbit.initial, orbit.period)

      for (const sample of [0, Math.floor(samples / 2), samples]) {
        expect(Math.abs(sumOfBodies(momentumX, sample))).toBeLessThan(1e-9)
        expect(Math.abs(sumOfBodies(angularMomentum, sample) - sumOfBodies(angularMomentum, 0))).toBeLessThan(1e-8)
      }
    },
  )
})

describe('choreographies', () => {
  it.each(['lagrange', 'figure-eight'] as const satisfies readonly OrbitSlug[])(
    'GIVEN %s, WHEN a body is shifted by a third of the period, THEN it lands on the position of another body',
    slug => {
      const { period, initial } = orbitBySlug(slug)
      const { positions } = traceOrbit(initial, period)
      const samples = sampleCount(positions) - 1
      const third = samples / 3

      const gap = Math.max(
        ...Array.from({ length: samples }, (_, sample) => {
          const shifted = (sample + third) % samples

          return Math.hypot(
            bodyX(positions, sample, 1) - bodyX(positions, shifted, 0),
            bodyY(positions, sample, 1) - bodyY(positions, shifted, 0),
          )
        }),
      )

      expect(gap).toBeLessThan(5e-3)
    },
  )
})
