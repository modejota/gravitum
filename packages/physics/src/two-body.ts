import { traceSketch, type Body, type ThreeBodyState, type Vector } from '#/three-body.ts'

export const BINARY_PERIOD = (2 * Math.PI) / Math.SQRT2

export const SAMPLES_PER_LAP = 200

const INTRUDER_DISTANCE = 2

const BINARY_SPEED = Math.SQRT2 / 2

export type BinaryRun = {
  readonly mass: number
  readonly laps: number
  readonly positions: Float32Array
  readonly closestPair: number
  readonly farthestPair: number
}

export function binaryWithIntruder(mass: number): ThreeBodyState {
  const first: Body = { mass: 1, position: { x: -0.5, y: 0 }, velocity: { x: 0, y: -BINARY_SPEED } }
  const second: Body = { mass: 1, position: { x: 0.5, y: 0 }, velocity: { x: 0, y: BINARY_SPEED } }

  const third: Body = {
    mass,
    position: { x: 0, y: INTRUDER_DISTANCE },
    velocity: { x: -Math.sqrt(2 / INTRUDER_DISTANCE), y: 0 },
  }

  const drift = {
    x: (third.velocity.x * mass) / (2 + mass),
    y: (third.velocity.y * mass) / (2 + mass),
  }

  return [atRest(first, drift), atRest(second, drift), atRest(third, drift)]
}

function atRest(body: Body, drift: Vector): Body {
  return { ...body, velocity: { x: body.velocity.x - drift.x, y: body.velocity.y - drift.y } }
}

export function runBinary(mass: number, laps: number): BinaryRun {
  const positions = traceSketch(binaryWithIntruder(mass), BINARY_PERIOD * laps, SAMPLES_PER_LAP * laps)
  let closestPair = Infinity
  let farthestPair = 0

  for (let sample = 0; sample * 6 < positions.length; sample++) {
    const index = sample * 6

    const gap = Math.hypot(
      (positions[index + 2] ?? 0) - (positions[index] ?? 0),
      (positions[index + 3] ?? 0) - (positions[index + 1] ?? 0),
    )

    closestPair = Math.min(closestPair, gap)
    farthestPair = Math.max(farthestPair, gap)
  }

  return { mass, laps, positions, closestPair, farthestPair }
}
