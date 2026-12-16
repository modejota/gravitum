import { bodyX, bodyY, type PositionBounds } from '@gravitum/physics/three-body'

export type CanvasViewport = {
  readonly width: number
  readonly height: number
  readonly scale: number
  readonly centerX: number
  readonly centerY: number
}

export const EMPTY_VIEWPORT: CanvasViewport = { width: 1, height: 1, scale: 1, centerX: 0, centerY: 0 }

export function fitViewport(
  bounds: PositionBounds,
  width: number,
  height: number,
  paddingFraction: number,
  minSpan = 1e-6,
): CanvasViewport {
  const spanX = Math.max(minSpan, bounds.maxX - bounds.minX)
  const spanY = Math.max(minSpan, bounds.maxY - bounds.minY)
  const inset = Math.min(width, height) * paddingFraction

  return {
    width,
    height,
    scale: Math.min((width - inset) / spanX, (height - inset) / spanY),
    centerX: (bounds.minX + bounds.maxX) / 2,
    centerY: (bounds.minY + bounds.maxY) / 2,
  }
}

export function projectBody(viewport: CanvasViewport, positions: Float32Array, sample: number, body: number) {
  return [
    viewport.width / 2 + (bodyX(positions, sample, body) - viewport.centerX) * viewport.scale,
    viewport.height / 2 - (bodyY(positions, sample, body) - viewport.centerY) * viewport.scale,
  ] as const
}
