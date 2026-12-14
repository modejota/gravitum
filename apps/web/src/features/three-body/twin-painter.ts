import { SAMPLES_PER_PERIOD } from '@gravitum/physics/three-body'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'

const TRAIL = 220

const PADDING = 0.12

const RADIUS = 6

type Frame = { readonly scale: number; readonly centerX: number; readonly centerY: number }

export class TwinPainter {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D
  readonly #reference: Float32Array
  readonly #nudged: Float32Array
  readonly #extent: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }
  #width = 1
  #height = 1

  constructor(canvas: HTMLCanvasElement, reference: Float32Array, nudged: Float32Array) {
    const context = canvas.getContext('2d')

    if (!context) throw new Error('Canvas 2D is not available')

    this.#canvas = canvas
    this.#context = context
    this.#reference = reference
    this.#nudged = nudged
    this.#extent = extentOf(reference.subarray(0, (SAMPLES_PER_PERIOD + 1) * 6))
    this.resize()
  }

  resize() {
    const rect = this.#canvas.getBoundingClientRect()
    const pixelRatio = Math.min(window.devicePixelRatio, 2)

    this.#width = Math.max(1, rect.width)
    this.#height = Math.max(1, rect.height)
    this.#canvas.width = Math.round(this.#width * pixelRatio)
    this.#canvas.height = Math.round(this.#height * pixelRatio)
    this.#context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  }

  paint(sample: number) {
    const frame = this.#frame()

    this.#context.clearRect(0, 0, this.#width, this.#height)

    for (const [body, ink] of ORBIT_INKS.entries()) {
      this.#trail(this.#reference, body, sample, frame, ink, [])
      this.#trail(this.#nudged, body, sample, frame, ink, [3, 4])
      this.#body(this.#reference, body, sample, frame, ink, true)
      this.#body(this.#nudged, body, sample, frame, ink, false)
    }
  }

  #frame(): Frame {
    const { minX, maxX, minY, maxY } = this.#extent
    const scale = Math.min(this.#width / (maxX - minX), this.#height / (maxY - minY)) * (1 - PADDING)

    return { scale, centerX: (minX + maxX) / 2, centerY: (minY + maxY) / 2 }
  }

  #point(positions: Float32Array, body: number, sample: number, frame: Frame) {
    const index = sample * 6 + body * 2
    const x = positions[index] ?? 0
    const y = positions[index + 1] ?? 0

    return [this.#width / 2 + (x - frame.centerX) * frame.scale, this.#height / 2 - (y - frame.centerY) * frame.scale]
  }

  #trail(positions: Float32Array, body: number, sample: number, frame: Frame, ink: string, dash: number[]) {
    const context = this.#context
    const first = Math.max(0, sample - TRAIL)

    context.beginPath()
    context.setLineDash(dash)
    context.strokeStyle = ink
    context.globalAlpha = 0.55
    context.lineWidth = 1.4

    for (let step = first; step <= sample; step++) {
      const [x = 0, y = 0] = this.#point(positions, body, step, frame)

      if (step === first) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    context.stroke()
    context.setLineDash([])
    context.globalAlpha = 1
  }

  #body(positions: Float32Array, body: number, sample: number, frame: Frame, ink: string, filled: boolean) {
    const context = this.#context
    const [x = 0, y = 0] = this.#point(positions, body, sample, frame)

    context.beginPath()
    context.arc(x, y, RADIUS, 0, Math.PI * 2)

    if (filled) {
      context.fillStyle = ink
      context.fill()

      return
    }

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
