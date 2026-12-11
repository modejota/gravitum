export type Vector = { readonly x: number; readonly y: number }

export type Body = { readonly position: Vector; readonly velocity: Vector }

export type ThreeBodyState = readonly [Body, Body, Body]

export type OrbitTrace = {
  readonly positions: Float32Array
  readonly samples: number
  readonly final: ThreeBodyState
  readonly closestApproach: number
}

export const SAMPLES_PER_PERIOD = 1500

const MAX_STEP = 7.5e-5

const YOSHIDA_W1 = 1 / (2 - Math.cbrt(2))

const YOSHIDA_W0 = -Math.cbrt(2) * YOSHIDA_W1

const DRIFTS = [YOSHIDA_W1 / 2, (YOSHIDA_W0 + YOSHIDA_W1) / 2, (YOSHIDA_W0 + YOSHIDA_W1) / 2, YOSHIDA_W1 / 2]

const KICKS = [YOSHIDA_W1, YOSHIDA_W0, YOSHIDA_W1]

type MovingBody = { x: number; y: number; vx: number; vy: number; ax: number; ay: number }

export function traceOrbit(initial: ThreeBodyState, period: number, periods = 1): OrbitTrace {
  const bodies = [toMoving(initial[0]), toMoving(initial[1]), toMoving(initial[2])] as const

  const pairs = [
    [bodies[0], bodies[1]],
    [bodies[0], bodies[2]],
    [bodies[1], bodies[2]],
  ] as const

  const stepsPerSample = Math.ceil(period / SAMPLES_PER_PERIOD / MAX_STEP)
  const step = period / SAMPLES_PER_PERIOD / stepsPerSample
  const samples = SAMPLES_PER_PERIOD * periods
  const positions = new Float32Array((samples + 1) * 6)
  let closestSquared = Infinity

  record(positions, 0, bodies)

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

    if (n % stepsPerSample === 0) record(positions, n / stepsPerSample, bodies)
  }

  return {
    positions,
    samples,
    final: [toBody(bodies[0]), toBody(bodies[1]), toBody(bodies[2])],
    closestApproach: Math.sqrt(closestSquared),
  }
}

export function energy(state: ThreeBodyState) {
  const [a, b, c] = state
  const kinetic = state.reduce((sum, body) => sum + (body.velocity.x ** 2 + body.velocity.y ** 2) / 2, 0)

  return kinetic - 1 / separation(a, b) - 1 / separation(a, c) - 1 / separation(b, c)
}

export function phaseSpaceDistance(from: ThreeBodyState, to: ThreeBodyState) {
  return Math.hypot(...difference(from[0], to[0]), ...difference(from[1], to[1]), ...difference(from[2], to[2]))
}

function accelerate(bodies: readonly MovingBody[], pairs: readonly (readonly [MovingBody, MovingBody])[]) {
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

    a.ax += dx * strength
    a.ay += dy * strength
    b.ax -= dx * strength
    b.ay -= dy * strength
    closestSquared = Math.min(closestSquared, squared)
  }

  return closestSquared
}

function record(positions: Float32Array, sample: number, bodies: readonly MovingBody[]) {
  positions.set(
    bodies.flatMap(body => [body.x, body.y]),
    sample * 6,
  )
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

function toMoving(body: Body): MovingBody {
  return { x: body.position.x, y: body.position.y, vx: body.velocity.x, vy: body.velocity.y, ax: 0, ay: 0 }
}

function toBody(body: MovingBody): Body {
  return { position: { x: body.x, y: body.y }, velocity: { x: body.vx, y: body.vy } }
}
