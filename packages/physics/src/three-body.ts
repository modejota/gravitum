export type Vector = { readonly x: number; readonly y: number }

export type Body = { readonly position: Vector; readonly velocity: Vector; readonly mass?: number }

export type ThreeBodyState = readonly [Body, Body, Body]

export type OrbitTrace = {
  readonly positions: Float32Array
  readonly kinetic: Float64Array
  readonly potential: Float64Array
  readonly momentumX: Float64Array
  readonly angularMomentum: Float64Array
  readonly samples: number
  readonly final: ThreeBodyState
  readonly closestApproach: number
}

export const BODY_COUNT = 3

export const POSITION_STRIDE = BODY_COUNT * 2

export const SAMPLES_PER_PERIOD = 1500

export type PositionBounds = {
  readonly minX: number
  readonly maxX: number
  readonly minY: number
  readonly maxY: number
}

export function sampleCount(positions: Float32Array) {
  return Math.floor(positions.length / POSITION_STRIDE)
}

export function bodyX(positions: Float32Array, sample: number, body: number) {
  return positions[sample * POSITION_STRIDE + body * 2] ?? 0
}

export function bodyY(positions: Float32Array, sample: number, body: number) {
  return positions[sample * POSITION_STRIDE + body * 2 + 1] ?? 0
}

export function positionsBounds(positions: Float32Array): PositionBounds {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  for (let index = 0; index < positions.length; index += 2) {
    const x = positions[index] ?? 0
    const y = positions[index + 1] ?? 0

    if (x < minX) minX = x

    if (x > maxX) maxX = x

    if (y < minY) minY = y

    if (y > maxY) maxY = y
  }

  return { minX, maxX, minY, maxY }
}

const MAX_STEP = 7.5e-5

const YOSHIDA_W1 = 1 / (2 - Math.cbrt(2))

const YOSHIDA_W0 = -Math.cbrt(2) * YOSHIDA_W1

const DRIFTS = [YOSHIDA_W1 / 2, (YOSHIDA_W0 + YOSHIDA_W1) / 2, (YOSHIDA_W0 + YOSHIDA_W1) / 2, YOSHIDA_W1 / 2]

const KICKS = [YOSHIDA_W1, YOSHIDA_W0, YOSHIDA_W1]

type MovingBody = { mass: number; x: number; y: number; vx: number; vy: number; ax: number; ay: number }

type Bodies = readonly [MovingBody, MovingBody, MovingBody]

type Pairs = readonly (readonly [MovingBody, MovingBody])[]

type Evolution = { readonly duration: number; readonly samples: number; readonly maxStep: number }

export type Return = {
  readonly time: number
  readonly distance: number
  readonly closestApproach: number
  readonly path: Float32Array
}

type Dip = Pick<Return, 'time' | 'distance'>

const SEARCH_STEP = 2e-4

const SCOUT_STEP = 1e-3

const SKETCH_STEP = 1e-3

const SEARCH_SAMPLES_PER_UNIT = 1000

const DEPARTURE = 0.5

const PATH_POINTS = 1500

export function traceOrbit(initial: ThreeBodyState, period: number, periods = 1): OrbitTrace {
  const samples = SAMPLES_PER_PERIOD * periods
  const positions = new Float32Array((samples + 1) * POSITION_STRIDE)
  const kinetic = new Float64Array(samples + 1)
  const potential = new Float64Array(samples + 1)
  const momentumX = new Float64Array((samples + 1) * BODY_COUNT)
  const angularMomentum = new Float64Array((samples + 1) * BODY_COUNT)

  const { final, closestApproach } = evolve(
    initial,
    { duration: period * periods, samples, maxStep: MAX_STEP },
    (sample, bodies, pairs) => {
      writePositions(positions, sample, bodies)

      kinetic[sample] = bodies.reduce((sum, body) => sum + (body.mass * (body.vx ** 2 + body.vy ** 2)) / 2, 0)
      potential[sample] = pairs.reduce((sum, [a, b]) => sum - (a.mass * b.mass) / Math.hypot(b.x - a.x, b.y - a.y), 0)

      for (const [index, body] of bodies.entries()) {
        momentumX[sample * BODY_COUNT + index] = body.mass * body.vx
        angularMomentum[sample * BODY_COUNT + index] = body.mass * (body.x * body.vy - body.y * body.vx)
      }
    },
  )

  return { positions, kinetic, potential, momentumX, angularMomentum, samples, final, closestApproach }
}

export function traceSketch(initial: ThreeBodyState, duration: number, samples: number) {
  const positions = new Float32Array((samples + 1) * POSITION_STRIDE)

  evolve(initial, { duration, samples, maxStep: SKETCH_STEP }, (sample, bodies) => {
    writePositions(positions, sample, bodies)
  })

  return positions
}

export function closestReturn(initial: ThreeBodyState, horizon: number): Return {
  const positions = new Float32Array((searchSamples(horizon) + 1) * POSITION_STRIDE)

  const search = searchDips(initial, horizon, SEARCH_STEP, (sample, bodies) => {
    writePositions(positions, sample, bodies)
  })

  return { ...search.dip, closestApproach: search.closestApproach, path: pathUntil(positions, search.last) }
}

export function scoutReturn(initial: ThreeBodyState, horizon: number): Pick<Return, 'distance' | 'closestApproach'> {
  const { dip, closestApproach } = searchDips(initial, horizon, SCOUT_STEP, () => undefined)

  return { distance: dip.distance, closestApproach }
}

function searchSamples(horizon: number) {
  return Math.ceil(horizon * SEARCH_SAMPLES_PER_UNIT)
}

function writePositions(positions: Float32Array, sample: number, bodies: Bodies) {
  const base = sample * POSITION_STRIDE

  positions[base] = bodies[0].x
  positions[base + 1] = bodies[0].y
  positions[base + 2] = bodies[1].x
  positions[base + 3] = bodies[1].y
  positions[base + 4] = bodies[2].x
  positions[base + 5] = bodies[2].y
}

function searchDips(
  initial: ThreeBodyState,
  horizon: number,
  maxStep: number,
  record: (sample: number, bodies: Bodies) => void,
) {
  const start = toBodies(initial)
  const samples = searchSamples(horizon)
  const interval = horizon / samples
  const squared = new Float64Array(samples + 1)

  const { closestApproach } = evolve(initial, { duration: horizon, samples, maxStep }, (sample, bodies) => {
    squared[sample] =
      squaredGap(bodies[0], start[0]) + squaredGap(bodies[1], start[1]) + squaredGap(bodies[2], start[2])
    record(sample, bodies)
  })

  const best = deepestDip(squared)

  const dip =
    best === undefined
      ? { time: horizon, distance: Math.sqrt(squared[samples] ?? 0) }
      : refineDip(squared, best, interval)

  return { dip, closestApproach, last: best ?? samples }
}

function deepestDip(squared: Float64Array) {
  const departed = squared.findIndex(value => value > DEPARTURE ** 2)

  if (departed === -1) return undefined

  let best: number | undefined

  for (let sample = departed + 1; sample < squared.length - 1; sample++) {
    const value = squared[sample] ?? Infinity
    const isDip = value <= (squared[sample - 1] ?? Infinity) && value <= (squared[sample + 1] ?? Infinity)

    if (isDip && (best === undefined || value < (squared[best] ?? Infinity))) best = sample
  }

  return best
}

function refineDip(squared: Float64Array, best: number, interval: number): Dip {
  const before = squared[best - 1] ?? 0
  const at = squared[best] ?? 0
  const after = squared[best + 1] ?? 0
  const curvature = before - 2 * at + after

  if (curvature <= 0) return { time: best * interval, distance: Math.sqrt(at) }

  const offset = (before - after) / (2 * curvature)

  return {
    time: (best + offset) * interval,
    distance: Math.sqrt(Math.max(0, at - ((before - after) * offset) / 4)),
  }
}

function pathUntil(positions: Float32Array, last: number) {
  const stride = Math.max(1, Math.ceil(last / PATH_POINTS))
  const kept = [...Array.from({ length: Math.floor(last / stride) + 1 }, (_, index) => index * stride), last]
  const path = new Float32Array(kept.length * POSITION_STRIDE)

  for (const [index, sample] of kept.entries()) {
    path.set(positions.subarray(sample * POSITION_STRIDE, (sample + 1) * POSITION_STRIDE), index * POSITION_STRIDE)
  }

  return path
}

function squaredGap(body: MovingBody, origin: MovingBody) {
  return (body.x - origin.x) ** 2 + (body.y - origin.y) ** 2 + (body.vx - origin.vx) ** 2 + (body.vy - origin.vy) ** 2
}

function evolve(
  initial: ThreeBodyState,
  { duration, samples, maxStep }: Evolution,
  visit: (sample: number, bodies: Bodies, pairs: Pairs) => void,
) {
  const bodies = toBodies(initial)

  const pairs: Pairs = [
    [bodies[0], bodies[1]],
    [bodies[0], bodies[2]],
    [bodies[1], bodies[2]],
  ]

  const stepsPerSample = Math.ceil(duration / samples / maxStep)
  const step = duration / samples / stepsPerSample
  let closestSquared = Infinity

  visit(0, bodies, pairs)

  for (let n = 1; n <= samples * stepsPerSample; n++) {
    for (const [stage, drift] of DRIFTS.entries()) {
      for (const body of bodies) {
        body.x += drift * step * body.vx
        body.y += drift * step * body.vy
      }

      const kick = KICKS[stage]

      if (kick === undefined) continue

      closestSquared = Math.min(closestSquared, accelerate(bodies, pairs))

      for (const body of bodies) {
        body.vx += kick * step * body.ax
        body.vy += kick * step * body.ay
      }
    }

    if (n % stepsPerSample === 0) visit(n / stepsPerSample, bodies, pairs)
  }

  return {
    final: [toBody(bodies[0]), toBody(bodies[1]), toBody(bodies[2])] as const,
    closestApproach: Math.sqrt(closestSquared),
  }
}

function massOf(body: Body) {
  return body.mass ?? 1
}

export function energy(state: ThreeBodyState) {
  const [a, b, c] = state

  const kinetic = state.reduce(
    (sum, body) => sum + (massOf(body) * (body.velocity.x ** 2 + body.velocity.y ** 2)) / 2,
    0,
  )

  return (
    kinetic -
    (massOf(a) * massOf(b)) / separation(a, b) -
    (massOf(a) * massOf(c)) / separation(a, c) -
    (massOf(b) * massOf(c)) / separation(b, c)
  )
}

export function phaseSpaceDistance(from: ThreeBodyState, to: ThreeBodyState) {
  return Math.hypot(...difference(from[0], to[0]), ...difference(from[1], to[1]), ...difference(from[2], to[2]))
}

function accelerate(bodies: Bodies, pairs: Pairs) {
  let closestSquared = Infinity

  for (const body of bodies) {
    body.ax = 0
    body.ay = 0
  }

  for (const [a, b] of pairs) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const squared = dx * dx + dy * dy
    const strength = 1 / (squared * Math.sqrt(squared))

    a.ax += b.mass * dx * strength
    a.ay += b.mass * dy * strength
    b.ax -= a.mass * dx * strength
    b.ay -= a.mass * dy * strength
    closestSquared = Math.min(closestSquared, squared)
  }

  return closestSquared
}

function separation(a: Body, b: Body) {
  return Math.hypot(b.position.x - a.position.x, b.position.y - a.position.y)
}

function difference(a: Body, b: Body) {
  return [
    a.position.x - b.position.x,
    a.position.y - b.position.y,
    a.velocity.x - b.velocity.x,
    a.velocity.y - b.velocity.y,
  ]
}

function toBodies(state: ThreeBodyState): Bodies {
  return [toMoving(state[0]), toMoving(state[1]), toMoving(state[2])]
}

function toMoving(body: Body): MovingBody {
  return {
    mass: massOf(body),
    x: body.position.x,
    y: body.position.y,
    vx: body.velocity.x,
    vy: body.velocity.y,
    ax: 0,
    ay: 0,
  }
}

function toBody(body: MovingBody): Body {
  return {
    position: { x: body.x, y: body.y },
    velocity: { x: body.vx, y: body.vy },
    ...(body.mass !== 1 ? { mass: body.mass } : {}),
  }
}
