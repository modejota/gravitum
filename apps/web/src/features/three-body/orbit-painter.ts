import { SAMPLES_PER_PERIOD } from '@gravitum/physics/three-body'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'

type Bounds = { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }

type Point = readonly [number, number]

const TRAIL_SAMPLES = Math.floor(SAMPLES_PER_PERIOD * 0.25)

const TRAIL_CHUNK = 10

const PADDING = 0.1

const LABEL_FONT = 'italic 15px "EB Garamond", Garamond, serif'

export class OrbitPainter {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D
  readonly #positions: Float32Array
  readonly #bounds: Bounds
  readonly #period: number
  #width = 1
  #height = 1

  constructor(canvas: HTMLCanvasElement, positions: Float32Array, period: number) {
    const context = canvas.getContext('2d')

    if (!context) throw new Error('Canvas 2D is not available')

    this.#canvas = canvas
    this.#context = context
    this.#positions = positions
    this.#bounds = boundsOf(positions)
    this.#period = period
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

  paint(time: number, trails: boolean) {
    const sample = Math.floor(((time % this.#period) / this.#period) * SAMPLES_PER_PERIOD)
    const toScreen = this.#projection()

    this.#context.clearRect(0, 0, this.#width, this.#height)

    for (const [body, ink] of ORBIT_INKS.entries()) {
      this.#paintPath(body, ink, toScreen)

      if (trails) this.#paintTrail(body, ink, sample, toScreen)
    }

    for (const [body, ink] of ORBIT_INKS.entries()) this.#paintBody(body, ink, toScreen(this.#at(sample, body)))
  }

  #projection() {
    const bounds = this.#bounds
    const padding = Math.min(this.#width, this.#height) * PADDING
    const spanX = Math.max(0.5, bounds.maxX - bounds.minX)
    const spanY = Math.max(0.5, bounds.maxY - bounds.minY)
    const scale = Math.min((this.#width - 2 * padding) / spanX, (this.#height - 2 * padding) / spanY)
    const middleX = (bounds.minX + bounds.maxX) / 2
    const middleY = (bounds.minY + bounds.maxY) / 2

    return ([x, y]: Point): Point => [this.#width / 2 + (x - middleX) * scale, this.#height / 2 - (y - middleY) * scale]
  }

  #paintPath(body: number, ink: string, toScreen: (point: Point) => Point) {
    const context = this.#context

    context.globalAlpha = 0.28
    context.strokeStyle = ink
    context.lineWidth = 0.8
    context.setLineDash([3, 3])
    context.beginPath()

    for (let sample = 0; sample <= SAMPLES_PER_PERIOD; sample += 2) context.lineTo(...toScreen(this.#at(sample, body)))

    context.stroke()
    context.setLineDash([])
    context.globalAlpha = 1
  }

  #paintTrail(body: number, ink: string, sample: number, toScreen: (point: Point) => Point) {
    const context = this.#context

    context.strokeStyle = ink
    context.lineCap = 'round'

    for (let age = TRAIL_SAMPLES; age > 0; age -= TRAIL_CHUNK) {
      const freshness = 1 - age / TRAIL_SAMPLES

      context.globalAlpha = 0.1 + freshness * 0.9
      context.lineWidth = 0.8 + freshness * 1.8
      context.beginPath()

      for (let offset = 0; offset <= TRAIL_CHUNK; offset++) {
        const index = (sample - age + offset + SAMPLES_PER_PERIOD) % SAMPLES_PER_PERIOD

        context.lineTo(...toScreen(this.#at(index, body)))
      }

      context.stroke()
    }

    context.globalAlpha = 1
  }

  #paintBody(body: number, ink: string, [x, y]: Point) {
    const context = this.#context

    context.fillStyle = ink
    context.strokeStyle = '#f2ede1'
    context.lineWidth = 2
    context.beginPath()
    context.arc(x, y, 7, 0, Math.PI * 2)
    context.fill()
    context.stroke()
    context.font = LABEL_FONT
    context.fillStyle = ink
    context.fillText(String(body + 1), x + 10, y - 9)
  }

  #at(sample: number, body: number): Point {
    const index = sample * 6 + body * 2

    return [this.#positions[index] ?? 0, this.#positions[index + 1] ?? 0]
  }
}

function boundsOf(positions: Float32Array): Bounds {
  const xs = positions.filter((_, index) => index % 2 === 0)
  const ys = positions.filter((_, index) => index % 2 === 1)

  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}
