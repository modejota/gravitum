import {
  bodyX,
  bodyY,
  POSITION_STRIDE,
  positionsBounds,
  SAMPLES_PER_PERIOD,
  type PositionBounds,
} from '@gravitum/physics/three-body'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import { sizeCanvas } from '#/lib/canvas.ts'

const TRAIL = 220

const PADDING = 0.12

const RADIUS = 6

export class TwinPainter {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D | null
  readonly #reference: Float32Array
  readonly #nudged: Float32Array
  readonly #extent: PositionBounds
  #width = 1
  #height = 1
  #scale = 1
  #centerX = 0
  #centerY = 0

  constructor(canvas: HTMLCanvasElement, reference: Float32Array, nudged: Float32Array) {
    this.#canvas = canvas
    this.#context = canvas.getContext('2d')
    this.#reference = reference
    this.#nudged = nudged
    this.#extent = positionsBounds(reference.subarray(0, (SAMPLES_PER_PERIOD + 1) * POSITION_STRIDE))
    this.resize()
  }

  resize() {
    if (!this.#context) return

    const { width, height } = sizeCanvas(this.#canvas, this.#context)

    this.#width = width
    this.#height = height

    const { minX, maxX, minY, maxY } = this.#extent
    const spanX = Math.max(1e-6, maxX - minX)
    const spanY = Math.max(1e-6, maxY - minY)

    this.#scale = Math.min(this.#width / spanX, this.#height / spanY) * (1 - PADDING)
    this.#centerX = (minX + maxX) / 2
    this.#centerY = (minY + maxY) / 2
  }

  paint(sample: number) {
    const context = this.#context

    if (!context) return

    context.clearRect(0, 0, this.#width, this.#height)

    for (const [body, ink] of ORBIT_INKS.entries()) {
      this.#trail(context, this.#reference, body, sample, ink, [])
      this.#trail(context, this.#nudged, body, sample, ink, [3, 4])
      this.#body(context, this.#reference, body, sample, ink, true)
      this.#body(context, this.#nudged, body, sample, ink, false)
    }
  }

  #screenX(positions: Float32Array, sample: number, body: number) {
    return this.#width / 2 + (bodyX(positions, sample, body) - this.#centerX) * this.#scale
  }

  #screenY(positions: Float32Array, sample: number, body: number) {
    return this.#height / 2 - (bodyY(positions, sample, body) - this.#centerY) * this.#scale
  }

  #trail(
    context: CanvasRenderingContext2D,
    positions: Float32Array,
    body: number,
    sample: number,
    ink: string,
    dash: number[],
  ) {
    const first = Math.max(0, sample - TRAIL)

    context.beginPath()
    context.setLineDash(dash)
    context.strokeStyle = ink
    context.globalAlpha = 0.55
    context.lineWidth = 1.4

    for (let step = first; step <= sample; step++) {
      const x = this.#screenX(positions, step, body)
      const y = this.#screenY(positions, step, body)

      if (step === first) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    context.stroke()
    context.setLineDash([])
    context.globalAlpha = 1
  }

  #body(
    context: CanvasRenderingContext2D,
    positions: Float32Array,
    body: number,
    sample: number,
    ink: string,
    filled: boolean,
  ) {
    const x = this.#screenX(positions, sample, body)
    const y = this.#screenY(positions, sample, body)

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
