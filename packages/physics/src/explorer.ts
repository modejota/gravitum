import { collinearStart, ORBITS, type OrbitSlug } from '#/orbits.ts'
import { closestReturn, scoutReturn, type Return } from '#/three-body.ts'

export type LaunchVelocity = { readonly x: number; readonly y: number }

export type Attempt = Return & { readonly velocity: LaunchVelocity }

export const SEARCH_HORIZON = 20

export const PERIODIC_ENOUGH = 1e-2

export const NEAR_COLLISION = 5e-3

export const RETURN_MAP = { cells: 36, fastest: 0.7 } as const

const FIRST_STRIDE = 4e-3

const FINEST_STRIDE = 1e-7

const MAX_TRIES = 160

const SAME_ORBIT = 1.5e-2

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

export function tryLaunch(velocity: LaunchVelocity): Attempt {
  return { velocity, ...closestReturn(collinearStart(velocity.x, velocity.y), SEARCH_HORIZON) }
}

export function scoutRow(row: number): Float32Array {
  const y = cellCentre(row)

  return Float32Array.from({ length: RETURN_MAP.cells }, (_, column) => {
    const { distance, closestApproach } = scoutReturn(collinearStart(cellCentre(column), y), SEARCH_HORIZON)

    return closestApproach < NEAR_COLLISION ? Infinity : distance
  })
}

export function cellCentre(index: number) {
  return ((index + 0.5) / RETURN_MAP.cells) * RETURN_MAP.fastest
}

export function isCollision(attempt: Attempt) {
  return attempt.closestApproach < NEAR_COLLISION
}

function score(attempt: Attempt) {
  return isCollision(attempt) ? Infinity : attempt.distance
}

export function* refineLaunch(velocity: LaunchVelocity): Generator<Attempt, Attempt> {
  let best = tryLaunch(velocity)
  let stride = FIRST_STRIDE
  let tries = 1

  while (stride > FINEST_STRIDE && tries < MAX_TRIES) {
    const candidates = DIRECTIONS.map(([dx, dy]) =>
      tryLaunch({ x: best.velocity.x + dx * stride, y: best.velocity.y + dy * stride }),
    )

    const closest = candidates.reduce((winner, attempt) => (score(attempt) < score(winner) ? attempt : winner))

    tries += candidates.length

    if (score(closest) < score(best)) {
      best = closest
      yield best
    } else {
      stride /= 2
    }
  }

  return best
}

export function matchingOrbit(velocity: LaunchVelocity): OrbitSlug | undefined {
  return ORBITS.find(orbit => {
    const [first, second, third] = orbit.initial
    const collinear = first.position.x === -1 && second.position.x === 1 && third.position.x === 0

    return collinear && Math.hypot(first.velocity.x - velocity.x, first.velocity.y - velocity.y) < SAME_ORBIT
  })?.slug
}
