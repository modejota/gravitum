import { positionsBounds, SAMPLES_PER_PERIOD, type PositionBounds } from '@gravitum/physics/three-body'

import { EMPTY_VIEWPORT, fitViewport, projectBody } from '#/features/three-body/canvas-viewport.ts'
import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import { sizeCanvas } from '#/lib/canvas.ts'

const TRAIL_SAMPLES = Math.floor(SAMPLES_PER_PERIOD * 0.25)

const TRAIL_CHUNK = 10

const PADDING = 0.2

const LABEL_FONT = 'italic 15px "EB Garamond", Garamond, serif'

export class OrbitPainter {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D | null
  readonly #backdrop: HTMLCanvasElement | null
  readonly #backdropContext: CanvasRenderingContext2D | null
  readonly #positions: Float32Array
  readonly #bounds: PositionBounds
  readonly #period: number
  readonly #halo: string
  #viewport = EMPTY_VIEWPORT

  constructor(canvas: HTMLCanvasElement, positions: Float32Array, period: number) {
    this.#canvas = canvas
    this.#context = canvas.getContext('2d')
    this.#backdrop = this.#context ? document.createElement('canvas') : null
    this.#backdropContext = this.#backdrop?.getContext('2d') ?? null
    this.#positions = positions
    this.#bounds = positionsBounds(positions)
    this.#period = period
    this.#halo = getComputedStyle(canvas).getPropertyValue('--paper').trim() || '#f2ede1'
    this.resize()
  }

  resize() {
    if (!this.#context) return

    const { width, height, pixelRatio } = sizeCanvas(this.#canvas, this.#context)

    this.#viewport = fitViewport(this.#bounds, width, height, PADDING, 0.5)
    this.#renderBackdrop(pixelRatio)
  }

  paint(time: number, trails: boolean) {
    const context = this.#context

    if (!context) return

    const sample = Math.floor(((time % this.#period) / this.#period) * SAMPLES_PER_PERIOD)

    context.clearRect(0, 0, this.#viewport.width, this.#viewport.height)

    if (this.#backdrop) context.drawImage(this.#backdrop, 0, 0, this.#viewport.width, this.#viewport.height)

    if (trails) {
      for (const [body, ink] of ORBIT_INKS.entries()) this.#paintTrail(context, body, ink, sample)
    }

    for (const [body, ink] of ORBIT_INKS.entries()) this.#paintBody(context, body, ink, sample)
  }

  #renderBackdrop(pixelRatio: number) {
    if (!this.#backdrop || !this.#backdropContext) return

    this.#backdrop.width = this.#canvas.width
    this.#backdrop.height = this.#canvas.height
    this.#backdropContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    this.#backdropContext.clearRect(0, 0, this.#viewport.width, this.#viewport.height)

    for (const [body, ink] of ORBIT_INKS.entries()) this.#paintPath(this.#backdropContext, body, ink)
  }

  #point(sample: number, body: number) {
    return projectBody(this.#viewport, this.#positions, sample, body)
  }

  #paintPath(context: CanvasRenderingContext2D, body: number, ink: string) {
    context.globalAlpha = 0.28
    context.strokeStyle = ink
    context.lineWidth = 0.8
    context.setLineDash([3, 3])
    context.beginPath()

    for (let sample = 0; sample <= SAMPLES_PER_PERIOD; sample += 2) {
      const [x, y] = this.#point(sample, body)

      context.lineTo(x, y)
    }

    context.stroke()
    context.setLineDash([])
    context.globalAlpha = 1
  }

  #paintTrail(context: CanvasRenderingContext2D, body: number, ink: string, sample: number) {
    context.strokeStyle = ink
    context.lineCap = 'round'

    for (let age = TRAIL_SAMPLES; age > 0; age -= TRAIL_CHUNK) {
      const freshness = 1 - age / TRAIL_SAMPLES

      context.globalAlpha = 0.1 + freshness * 0.9
      context.lineWidth = 0.8 + freshness * 1.8
      context.beginPath()

      for (let offset = 0; offset <= TRAIL_CHUNK; offset++) {
        const at = (sample - age + offset + SAMPLES_PER_PERIOD) % SAMPLES_PER_PERIOD
        const [x, y] = this.#point(at, body)

        context.lineTo(x, y)
      }

      context.stroke()
    }

    context.globalAlpha = 1
  }

  #paintBody(context: CanvasRenderingContext2D, body: number, ink: string, sample: number) {
    const [x, y] = this.#point(sample, body)

    context.fillStyle = ink
    context.strokeStyle = this.#halo
    context.lineWidth = 2
    context.beginPath()
    context.arc(x, y, 7, 0, Math.PI * 2)
    context.fill()
    context.stroke()
    context.font = LABEL_FONT
    context.fillStyle = ink
    context.fillText(String(body + 1), x + 10, y - 9)
  }
}
