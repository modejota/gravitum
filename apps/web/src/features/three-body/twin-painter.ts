import { POSITION_STRIDE, positionsBounds, SAMPLES_PER_PERIOD, type PositionBounds } from '@gravitum/physics/three-body'

import { EMPTY_VIEWPORT, fitViewport, projectBody } from '#/features/three-body/canvas-viewport.ts'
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
  #viewport = EMPTY_VIEWPORT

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

    this.#viewport = fitViewport(this.#extent, width, height, PADDING)
  }

  paint(sample: number) {
    const context = this.#context

    if (!context) return

    context.clearRect(0, 0, this.#viewport.width, this.#viewport.height)

    for (const [body, ink] of ORBIT_INKS.entries()) {
      this.#trail(context, this.#reference, body, sample, ink, [])
      this.#trail(context, this.#nudged, body, sample, ink, [3, 4])
      this.#body(context, this.#reference, body, sample, ink, true)
      this.#body(context, this.#nudged, body, sample, ink, false)
    }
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
      const [x, y] = projectBody(this.#viewport, positions, step, body)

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
    const [x, y] = projectBody(this.#viewport, positions, sample, body)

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
