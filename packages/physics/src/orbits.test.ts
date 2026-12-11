import { describe, expect, it } from 'vitest'

import { measureOrbit, ORBITS, type Orbit } from '#/orbits.ts'
import { energy, traceOrbit, type Body, type ThreeBodyState } from '#/three-body.ts'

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
  const [first, second, third] = orbit.initial

  const nudged: ThreeBodyState = [
    { ...first, position: { x: first.position.x + PERTURBATION, y: first.position.y } },
    second,
    third,
  ]

  const reference = traceOrbit(orbit.initial, orbit.period, STABILITY_PERIODS).final
  const perturbed = traceOrbit(nudged, orbit.period, STABILITY_PERIODS).final

  return Math.max(
    distance(reference[0], perturbed[0]),
    distance(reference[1], perturbed[1]),
    distance(reference[2], perturbed[2]),
  )
}

function distance(a: Body, b: Body) {
  return Math.hypot(b.position.x - a.position.x, b.position.y - a.position.y)
}
