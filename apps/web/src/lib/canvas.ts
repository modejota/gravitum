export type CanvasSize = {
  readonly width: number
  readonly height: number
  readonly pixelRatio: number
}

export function sizeCanvas(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): CanvasSize {
  const rect = canvas.getBoundingClientRect()
  const pixelRatio = Math.min(window.devicePixelRatio, 2)
  const width = Math.max(1, rect.width)
  const height = Math.max(1, rect.height)

  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

  return { width, height, pixelRatio }
}
