import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'

const PADDING = 0.14

const RADIUS = 6

export function paintPaths(canvas: HTMLCanvasElement, positions: Float32Array) {
  const context = canvas.getContext('2d')

  if (!context) return

  const rect = canvas.getBoundingClientRect()
  const pixelRatio = Math.min(window.devicePixelRatio, 2)
  const width = Math.max(1, rect.width)
  const height = Math.max(1, rect.height)

  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.clearRect(0, 0, width, height)

  const { minX, maxX, minY, maxY } = extentOf(positions)
  const scale = Math.min(width / (maxX - minX || 1), height / (maxY - minY || 1)) * (1 - PADDING)

  const point = (sample: number, body: number) => {
    const index = sample * 6 + body * 2

    return [
      width / 2 + ((positions[index] ?? 0) - (minX + maxX) / 2) * scale,
      height / 2 - ((positions[index + 1] ?? 0) - (minY + maxY) / 2) * scale,
    ] as const
  }

  const samples = positions.length / 6

  for (const [body, ink] of ORBIT_INKS.entries()) {
    context.beginPath()
    context.strokeStyle = ink
    context.globalAlpha = 0.7
    context.lineWidth = 1.4

    for (let sample = 0; sample < samples; sample++) {
      const [x, y] = point(sample, body)

      if (sample === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    context.stroke()
    context.globalAlpha = 1

    const [startX, startY] = point(0, body)
    const [endX, endY] = point(samples - 1, body)

    context.beginPath()
    context.arc(startX, startY, RADIUS, 0, Math.PI * 2)
    context.fillStyle = ink
    context.fill()
    context.beginPath()
    context.arc(endX, endY, RADIUS + 3, 0, Math.PI * 2)
    context.lineWidth = 2
    context.strokeStyle = ink
    context.stroke()
  }
}

function extentOf(positions: Float32Array) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  for (let index = 0; index < positions.length; index += 2) {
    const x = positions[index] ?? 0
    const y = positions[index + 1] ?? 0

    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }

  return { minX, maxX, minY, maxY }
}
