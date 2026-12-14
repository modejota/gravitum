import { bodyX, bodyY, positionsBounds, sampleCount } from '@gravitum/physics/three-body'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import { sizeCanvas } from '#/lib/canvas.ts'

const PADDING = 0.14

const RADIUS = 6

export function paintPaths(canvas: HTMLCanvasElement, positions: Float32Array) {
  const context = canvas.getContext('2d')

  if (!context) return

  const { width, height } = sizeCanvas(canvas, context)

  context.clearRect(0, 0, width, height)

  const { minX, maxX, minY, maxY } = positionsBounds(positions)
  const scale = Math.min(width / (maxX - minX || 1), height / (maxY - minY || 1)) * (1 - PADDING)

  const point = (sample: number, body: number) =>
    [
      width / 2 + (bodyX(positions, sample, body) - (minX + maxX) / 2) * scale,
      height / 2 - (bodyY(positions, sample, body) - (minY + maxY) / 2) * scale,
    ] as const

  const samples = sampleCount(positions)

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
