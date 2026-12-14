import {
  BODY_COUNT,
  bodyX,
  bodyY,
  energy,
  phaseSpaceDistance,
  SAMPLES_PER_PERIOD,
  traceOrbit,
  type ThreeBodyState,
  type Vector,
} from '#/three-body.ts'

export const ORBIT_SLUGS = ['lagrange', 'figure-eight', 'butterfly-i', 'goggles', 'moth-i', 'yin-yang-i'] as const

export type OrbitSlug = (typeof ORBIT_SLUGS)[number]

export type Stability = 'stable' | 'unstable'

export type Orbit = {
  readonly slug: OrbitSlug
  readonly period: number
  readonly initial: ThreeBodyState
  readonly discoveredIn: number
  readonly stability: Stability
  readonly collinearVelocity?: Vector
}

export type Divergence = {
  readonly nudge: number
  readonly periods: number
  readonly reference: Float32Array
  readonly nudged: Float32Array
  readonly separation: Float32Array
}

type OrbitMeasurements = {
  readonly energy: number
  readonly closestApproach: number
  readonly closureError: number
}

const LAGRANGE_SPEED = 3 ** -0.25

const HALF_SQRT_3 = Math.sqrt(3) / 2

const ORBITS_BY_SLUG: Record<OrbitSlug, Orbit> = {
  lagrange: {
    slug: 'lagrange',
    period: 2 * Math.PI * 3 ** 0.25,
    initial: [
      { position: { x: 1, y: 0 }, velocity: { x: 0, y: LAGRANGE_SPEED } },
      {
        position: { x: -0.5, y: HALF_SQRT_3 },
        velocity: { x: -LAGRANGE_SPEED * HALF_SQRT_3, y: -LAGRANGE_SPEED / 2 },
      },
      {
        position: { x: -0.5, y: -HALF_SQRT_3 },
        velocity: { x: LAGRANGE_SPEED * HALF_SQRT_3, y: -LAGRANGE_SPEED / 2 },
      },
    ],
    discoveredIn: 1772,
    stability: 'unstable',
  },
  'figure-eight': {
    slug: 'figure-eight',
    period: 6.324449,
    initial: collinearStart(0.347111, 0.532728),
    collinearVelocity: { x: 0.347111, y: 0.532728 },
    discoveredIn: 1993,
    stability: 'stable',
  },
  'butterfly-i': {
    slug: 'butterfly-i',
    period: 6.234671,
    initial: collinearStart(0.306893, 0.125507),
    collinearVelocity: { x: 0.306893, y: 0.125507 },
    discoveredIn: 2013,
    stability: 'stable',
  },
  goggles: {
    slug: 'goggles',
    period: 10.466818,
    initial: collinearStart(0.0833, 0.127889),
    collinearVelocity: { x: 0.0833, y: 0.127889 },
    discoveredIn: 2013,
    stability: 'unstable',
  },
  'moth-i': {
    slug: 'moth-i',
    period: 14.893911,
    initial: collinearStart(0.464445, 0.39606),
    collinearVelocity: { x: 0.464445, y: 0.39606 },
    discoveredIn: 2013,
    stability: 'stable',
  },
  'yin-yang-i': {
    slug: 'yin-yang-i',
    period: 17.32837,
    initial: collinearStart(0.513938, 0.304736),
    collinearVelocity: { x: 0.513938, y: 0.304736 },
    discoveredIn: 2013,
    stability: 'stable',
  },
}

export const ORBITS: readonly Orbit[] = ORBIT_SLUGS.map(slug => ORBITS_BY_SLUG[slug])

export function orbitBySlug(slug: OrbitSlug) {
  return ORBITS_BY_SLUG[slug]
}

export function measureOrbit(orbit: Orbit): OrbitMeasurements {
  const trace = traceOrbit(orbit.initial, orbit.period)

  return {
    energy: energy(orbit.initial),
    closestApproach: trace.closestApproach,
    closureError: phaseSpaceDistance(trace.final, orbit.initial),
  }
}

export function divergenceAfterNudge(orbit: Orbit, nudge: number, periods: number): Divergence {
  const [first, second, third] = orbit.initial
  const moved = { ...first, position: { x: first.position.x + nudge, y: first.position.y } }
  const reference = traceOrbit(orbit.initial, orbit.period, periods).positions
  const nudged = traceOrbit([moved, second, third], orbit.period, periods).positions
  const separation = new Float32Array(SAMPLES_PER_PERIOD * periods + 1)

  for (const sample of separation.keys()) separation[sample] = widestGap(reference, nudged, sample)

  return { nudge, periods, reference, nudged, separation }
}

function widestGap(reference: Float32Array, nudged: Float32Array, sample: number) {
  let widest = 0

  for (let body = 0; body < BODY_COUNT; body++) {
    const dx = bodyX(nudged, sample, body) - bodyX(reference, sample, body)
    const dy = bodyY(nudged, sample, body) - bodyY(reference, sample, body)

    widest = Math.max(widest, Math.hypot(dx, dy))
  }

  return widest
}

export function collinearStart(vx: number, vy: number): ThreeBodyState {
  return [
    { position: { x: -1, y: 0 }, velocity: { x: vx, y: vy } },
    { position: { x: 1, y: 0 }, velocity: { x: vx, y: vy } },
    { position: { x: 0, y: 0 }, velocity: { x: -2 * vx, y: -2 * vy } },
  ]
}
