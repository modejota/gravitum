import type { Orbit } from '@gravitum/physics/orbits'
import { SAMPLES_PER_PERIOD, traceOrbit } from '@gravitum/physics/three-body'

export type OrbitOutline = {
  readonly viewBox: string
  readonly paths: readonly [string, string, string]
  readonly starts: readonly [Point, Point, Point]
  readonly launches: readonly [Point, Point, Point]
}

type Point = { readonly x: number; readonly y: number }

const SIZE = 100

const PADDING = 6

const STRIDE = 4

export function orbitOutline(orbit: Orbit): OrbitOutline {
  const { positions } = traceOrbit(orbit.initial, orbit.period)
  const xs = positions.filter((_, index) => index % 2 === 0)
  const ys = positions.filter((_, index) => index % 2 === 1)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY)
  const scale = (SIZE - 2 * PADDING) / span
  const offsetX = (SIZE - (Math.max(...xs) - minX) * scale) / 2
  const offsetY = (SIZE - (Math.max(...ys) - minY) * scale) / 2

  const pointAt = (sample: number, body: number): Point => ({
    x: round(offsetX + ((positions[sample * 6 + body * 2] ?? 0) - minX) * scale),
    y: round(SIZE - offsetY - ((positions[sample * 6 + body * 2 + 1] ?? 0) - minY) * scale),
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
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    paths: [pathOf(0), pathOf(1), pathOf(2)],
    starts: [pointAt(0, 0), pointAt(0, 1), pointAt(0, 2)],
    launches: [launchOf(0), launchOf(1), launchOf(2)],
  }
}

function round(value: number) {
  return Math.round(value * 100) / 100
}
