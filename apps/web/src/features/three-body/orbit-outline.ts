import type { Orbit } from '@gravitum/physics/orbits'
import { bodyX, bodyY, positionsBounds, SAMPLES_PER_PERIOD, traceOrbit } from '@gravitum/physics/three-body'

export type OrbitOutline = {
  readonly viewBox: string
  readonly paths: readonly [string, string, string]
  readonly starts: readonly [Point, Point, Point]
  readonly launches: readonly [Point, Point, Point]
}

type Point = { readonly x: number; readonly y: number }

export const OUTLINE_SIZE = 100

const PADDING = 6

const STRIDE = 4

export function orbitOutline(orbit: Orbit): OrbitOutline {
  const { positions } = traceOrbit(orbit.initial, orbit.period)
  const { minX, maxX, minY, maxY } = positionsBounds(positions)
  const span = Math.max(maxX - minX, maxY - minY)
  const scale = (OUTLINE_SIZE - 2 * PADDING) / span
  const offsetX = (OUTLINE_SIZE - (maxX - minX) * scale) / 2
  const offsetY = (OUTLINE_SIZE - (maxY - minY) * scale) / 2

  const pointAt = (sample: number, body: number): Point => ({
    x: round(offsetX + (bodyX(positions, sample, body) - minX) * scale),
    y: round(OUTLINE_SIZE - offsetY - (bodyY(positions, sample, body) - minY) * scale),
  })

  const pathOf = (body: number) => {
    const points = Array.from({ length: SAMPLES_PER_PERIOD / STRIDE + 1 }, (_, step) => pointAt(step * STRIDE, body))

    return `M${points.map(point => `${point.x} ${point.y}`).join('L')}Z`
  }

  const launchOf = (body: number): Point => {
    const { velocity } = orbit.initial[body] ?? { velocity: { x: 0, y: 0 } }

    return { x: round(velocity.x * scale), y: round(-velocity.y * scale) }
  }

  return {
    viewBox: `0 0 ${OUTLINE_SIZE} ${OUTLINE_SIZE}`,
    paths: [pathOf(0), pathOf(1), pathOf(2)],
    starts: [pointAt(0, 0), pointAt(0, 1), pointAt(0, 2)],
    launches: [launchOf(0), launchOf(1), launchOf(2)],
  }
}

function round(value: number) {
  return Math.round(value * 100) / 100
}
