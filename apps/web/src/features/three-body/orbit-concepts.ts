import { ORBITS, orbitBySlug, type Orbit, type OrbitSlug } from '@gravitum/physics/orbits'
import { bodyX, bodyY, energy, sampleCount, traceOrbit, type Vector } from '@gravitum/physics/three-body'

const CONCEPT_IDS = [
  'force',
  'rotation',
  'choreographyCircle',
  'scale',
  'choreographyEight',
  'halfLap',
  'start',
  'bound',
  'periodRatio',
] as const

export type ConceptId = (typeof CONCEPT_IDS)[number]

export const ORBIT_CONCEPTS: Record<OrbitSlug, readonly ConceptId[]> = {
  lagrange: ['force', 'rotation', 'choreographyCircle', 'scale'],
  'figure-eight': ['choreographyEight', 'halfLap', 'start', 'bound'],
  'butterfly-i': ['start', 'halfLap', 'bound', 'periodRatio'],
  goggles: ['start', 'halfLap', 'bound', 'periodRatio'],
  'moth-i': ['start', 'halfLap', 'bound', 'periodRatio'],
  'yin-yang-i': ['start', 'halfLap', 'bound', 'periodRatio'],
}

const KEPLER_SCALING = 3 / 2

const SIMILAR_PERIOD = 1.05

function clean(value: number) {
  return Math.abs(value) < 1e-9 ? 0 : value
}

function cleanVector({ x, y }: Vector): Vector {
  return { x: clean(x), y: clean(y) }
}

function norm({ x, y }: Vector) {
  return Math.hypot(x, y)
}

function between(from: Vector, to: Vector): Vector {
  return { x: to.x - from.x, y: to.y - from.y }
}

export function angularMomentum({ initial }: Orbit) {
  return clean(
    initial.reduce((sum, { position, velocity }) => sum + position.x * velocity.y - position.y * velocity.x, 0),
  )
}

export function triangleFigures(orbit: Orbit) {
  const [first, second] = orbit.initial
  const side = norm(between(first.position, second.position))
  const radius = norm(first.position)
  const speed = norm(first.velocity)
  const pair = 1 / side ** 2
  const pull = 2 * pair * Math.cos(Math.PI / 6)

  return { side, radius, speed, pair, pull, needed: speed ** 2 / radius, omega: speed / radius }
}

export function startFigures(orbit: Orbit) {
  const [first, , third] = orbit.initial

  const momentum = orbit.initial.reduce((sum, { velocity }) => ({ x: sum.x + velocity.x, y: sum.y + velocity.y }), {
    x: 0,
    y: 0,
  })

  return {
    shared: first.velocity,
    centre: third.velocity,
    momentum: cleanVector(momentum),
    angularMomentum: angularMomentum(orbit),
  }
}

export function halfLapFigures(orbit: Orbit) {
  const { positions } = traceOrbit(orbit.initial, orbit.period)
  const half = (sampleCount(positions) - 1) / 2

  const at = (body: number): Vector => ({
    x: bodyX(positions, half, body),
    y: bodyY(positions, half, body),
  })

  const [first, second, third] = [at(0), at(1), at(2)] as const

  return {
    time: orbit.period / 2,
    centreDistance: norm(third),
    outerDistance: norm(first),
    oppositeGap: norm({ x: first.x + second.x, y: first.y + second.y }),
  }
}

export function energyFigures(orbit: Orbit) {
  const total = energy(orbit.initial)
  const kinetic = orbit.initial.reduce((sum, { velocity }) => sum + norm(velocity) ** 2 / 2, 0)
  const bindingOrder = ORBITS.toSorted((a, b) => energy(a.initial) - energy(b.initial))

  return {
    total,
    kinetic,
    potential: total - kinetic,
    rank: bindingOrder.indexOf(orbit) + 1,
  }
}

export function periodFigures(orbit: Orbit) {
  const reference = orbitBySlug('figure-eight').period
  const ratio = orbit.period / reference

  return { reference, ratio, similar: Math.abs(ratio - 1) < SIMILAR_PERIOD - 1 }
}

export function periodAfterDoublingDistances(orbit: Orbit) {
  return orbit.period * 2 ** KEPLER_SCALING
}
