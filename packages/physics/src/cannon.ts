import type { Vector } from '#/three-body.ts'

export type CannonShot = {
  readonly speedRatio: number
  readonly path: readonly Vector[]
  readonly outcome: 'lands' | 'orbits' | 'returns' | 'escapes'
}

export const PLANET_RADIUS = 1

export const MOUNTAIN_TOP = 1.2

export const HORIZON = 4.5

const STEP = 2e-3

const SAMPLE_EVERY = 10

const MAX_STEPS = 200_000

export function circularSpeed(radius: number) {
  return Math.sqrt(1 / radius)
}

export function fireCannon(speedRatio: number): CannonShot {
  const position = { x: 0, y: MOUNTAIN_TOP }
  const velocity = { x: speedRatio * circularSpeed(MOUNTAIN_TOP), y: 0 }
  const path: Vector[] = [{ ...position }]
  let swept = 0

  for (let step = 1; step <= MAX_STEPS; step++) {
    const angleBefore = Math.atan2(position.x, position.y)

    kick(position, velocity, STEP / 2)
    position.x += velocity.x * STEP
    position.y += velocity.y * STEP
    kick(position, velocity, STEP / 2)
    swept += wrap(Math.atan2(position.x, position.y) - angleBefore)

    if (Math.hypot(position.x, position.y) <= PLANET_RADIUS) {
      path.push(onSurface(position))

      return { speedRatio, path, outcome: 'lands' }
    }

    if (Math.hypot(position.x, position.y) >= HORIZON) {
      path.push({ ...position })

      return { speedRatio, path, outcome: isBound(speedRatio) ? 'returns' : 'escapes' }
    }

    if (swept >= 2 * Math.PI) {
      path.push(path[0] ?? position)

      return { speedRatio, path, outcome: 'orbits' }
    }

    if (step % SAMPLE_EVERY === 0) path.push({ ...position })
  }

  throw new Error(`The shot at ${speedRatio} of circular speed neither landed nor closed`)
}

export function escapeSpeed(radius: number) {
  return Math.SQRT2 * circularSpeed(radius)
}

export function farthestDistance(speedRatio: number) {
  if (!isBound(speedRatio)) return Number.POSITIVE_INFINITY

  const squared = speedRatio ** 2

  return MOUNTAIN_TOP * Math.max(1, squared / (2 - squared))
}

function isBound(speedRatio: number) {
  return speedRatio < Math.SQRT2
}

function kick(position: { x: number; y: number }, velocity: { x: number; y: number }, duration: number) {
  const distance = Math.hypot(position.x, position.y)
  const strength = duration / distance ** 3

  velocity.x -= position.x * strength
  velocity.y -= position.y * strength
}

function wrap(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

function onSurface(position: Vector): Vector {
  const distance = Math.hypot(position.x, position.y)

  return { x: (position.x / distance) * PLANET_RADIUS, y: (position.y / distance) * PLANET_RADIUS }
}
