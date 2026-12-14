import { SAMPLES_PER_PERIOD } from '@gravitum/physics/three-body'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'

type Bounds = { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }

const TRAIL_SAMPLES = Math.floor(SAMPLES_PER_PERIOD * 0.25)

const TRAIL_CHUNK = 10

const PADDING = 0.1

const LABEL_FONT = 'italic 15px "EB Garamond", Garamond, serif'

export class OrbitPainter {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D | null
  readonly #backdrop: HTMLCanvasElement | null
  readonly #backdropContext: CanvasRenderingContext2D | null
  readonly #positions: Float32Array
  readonly #bounds: Bounds
  readonly #period: number
  #width = 1
  #height = 1
  #scale = 1
  #middleX = 0
  #middleY = 0

  constructor(canvas: HTMLCanvasElement, positions: Float32Array, period: number) {
    this.#canvas = canvas
    this.#context = canvas.getContext('2d')
    this.#backdrop = this.#context ? document.createElement('canvas') : null
    this.#backdropContext = this.#backdrop?.getContext('2d') ?? null
    this.#positions = positions
    this.#bounds = boundsOf(positions)
    this.#period = period
    this.resize()
  }

  resize() {
    if (!this.#context) return

    const rect = this.#canvas.getBoundingClientRect()
    const pixelRatio = Math.min(window.devicePixelRatio, 2)

    this.#width = Math.max(1, rect.width)
    this.#height = Math.max(1, rect.height)
    this.#canvas.width = Math.round(this.#width * pixelRatio)
    this.#canvas.height = Math.round(this.#height * pixelRatio)
    this.#context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    const { minX, maxX, minY, maxY } = this.#bounds
    const padding = Math.min(this.#width, this.#height) * PADDING
    const spanX = Math.max(0.5, maxX - minX)
    const spanY = Math.max(0.5, maxY - minY)

    this.#scale = Math.min((this.#width - 2 * padding) / spanX, (this.#height - 2 * padding) / spanY)
    this.#middleX = (minX + maxX) / 2
    this.#middleY = (minY + maxY) / 2

    this.#renderBackdrop(pixelRatio)
  }

  paint(time: number, trails: boolean) {
    const context = this.#context

    if (!context) return

    const sample = Math.floor(((time % this.#period) / this.#period) * SAMPLES_PER_PERIOD)

    context.clearRect(0, 0, this.#width, this.#height)

    if (this.#backdrop) {
      context.drawImage(this.#backdrop, 0, 0, this.#width, this.#height)
    } else {
      for (const [body, ink] of ORBIT_INKS.entries()) this.#paintPath(context, body, ink)
    }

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
    this.#backdropContext.clearRect(0, 0, this.#width, this.#height)

    for (const [body, ink] of ORBIT_INKS.entries()) this.#paintPath(this.#backdropContext, body, ink)
  }

  #screenX(index: number) {
    return this.#width / 2 + ((this.#positions[index] ?? 0) - this.#middleX) * this.#scale
  }

  #screenY(index: number) {
    return this.#height / 2 - ((this.#positions[index + 1] ?? 0) - this.#middleY) * this.#scale
  }

  #paintPath(context: CanvasRenderingContext2D, body: number, ink: string) {
    context.globalAlpha = 0.28
    context.strokeStyle = ink
    context.lineWidth = 0.8
    context.setLineDash([3, 3])
    context.beginPath()

    for (let sample = 0; sample <= SAMPLES_PER_PERIOD; sample += 2) {
      const index = sample * 6 + body * 2

      context.lineTo(this.#screenX(index), this.#screenY(index))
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
        const index = ((sample - age + offset + SAMPLES_PER_PERIOD) % SAMPLES_PER_PERIOD) * 6 + body * 2

        context.lineTo(this.#screenX(index), this.#screenY(index))
      }

      context.stroke()
    }

    context.globalAlpha = 1
  }

  #paintBody(context: CanvasRenderingContext2D, body: number, ink: string, sample: number) {
    const index = sample * 6 + body * 2
    const x = this.#screenX(index)
    const y = this.#screenY(index)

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
}

function boundsOf(positions: Float32Array): Bounds {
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
