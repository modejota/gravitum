import type { Orbit, OrbitSlug } from '@gravitum/physics/orbits'
import { SAMPLES_PER_PERIOD, traceOrbit } from '@gravitum/physics/three-body'

export const BODY_COLORS = ['#7CC4FF', '#FF9548', '#EDEFF5'] as const

export const BODY_TEXT_CLASSES = ['text-[#7CC4FF]', 'text-[#FF9548]', 'text-[#EDEFF5]'] as const

export const BODY_DOT_CLASSES = ['bg-[#7CC4FF]', 'bg-[#FF9548]', 'bg-[#EDEFF5]'] as const

export type Framing = 'preview' | 'stage'

type Track = { readonly positions: Float32Array; readonly bounds: Bounds }

type Bounds = { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }

type Insets = { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }

type Star = {
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly alpha: number
  readonly phase: number
}

type Point = readonly [number, number]

const TRAIL_SAMPLES = Math.floor(SAMPLES_PER_PERIOD * 0.3)

const TRAIL_CHUNK = 12

const WIDE_STAGE = 1024

const WIDE_STAGE_INSETS: Insets = { left: 470, right: 340, top: 96, bottom: 170 }

const tracks = new Map<OrbitSlug, Track>()

export class OrbitPainter {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D
  readonly #track: Track
  readonly #period: number
  readonly #framing: Framing
  #width = 1
  #height = 1
  #stars: readonly Star[] = []

  constructor(canvas: HTMLCanvasElement, orbit: Orbit, framing: Framing) {
    const context = canvas.getContext('2d')

    if (!context) throw new Error('Canvas 2D is not available')

    this.#canvas = canvas
    this.#context = context
    this.#track = trackFor(orbit)
    this.#period = orbit.period
    this.#framing = framing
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
    this.#stars = starsFor(this.#width, this.#height)
  }

  paint(time: number, trails: boolean, twinkle: number) {
    const sample = Math.floor(((time % this.#period) / this.#period) * SAMPLES_PER_PERIOD)
    const toScreen = this.#projection()

    this.#paintSky(twinkle)

    for (const [body, color] of BODY_COLORS.entries()) {
      this.#paintPath(body, color, toScreen)

      if (trails) this.#paintTrail(body, color, sample, toScreen)
    }

    for (const [body, color] of BODY_COLORS.entries()) this.#paintBody(body, color, toScreen(this.#at(sample, body)))
  }

  #projection() {
    const { bounds } = this.#track
    const insets = this.#insets()
    const spanX = Math.max(0.5, bounds.maxX - bounds.minX)
    const spanY = Math.max(0.5, bounds.maxY - bounds.minY)

    const scale = Math.min(
      (this.#width - insets.left - insets.right) / spanX,
      (this.#height - insets.top - insets.bottom) / spanY,
    )

    const centerX = (insets.left + this.#width - insets.right) / 2
    const centerY = (insets.top + this.#height - insets.bottom) / 2
    const middleX = (bounds.minX + bounds.maxX) / 2
    const middleY = (bounds.minY + bounds.maxY) / 2

    return ([x, y]: Point): Point => [centerX + (x - middleX) * scale, centerY - (y - middleY) * scale]
  }

  #insets(): Insets {
    if (this.#framing === 'stage' && this.#width >= WIDE_STAGE) return WIDE_STAGE_INSETS

    const padding = Math.min(this.#width, this.#height) * (this.#framing === 'stage' ? 0.1 : 0.14)

    return { left: padding, right: padding, top: padding, bottom: padding }
  }

  #paintSky(twinkle: number) {
    const context = this.#context

    const glow = context.createRadialGradient(
      this.#width / 2,
      this.#height / 2,
      0,
      this.#width / 2,
      this.#height / 2,
      Math.max(this.#width, this.#height) * 0.6,
    )

    glow.addColorStop(0, 'rgba(60, 70, 140, 0.22)')
    glow.addColorStop(1, 'rgba(4, 6, 12, 0)')
    context.fillStyle = '#04060c'
    context.fillRect(0, 0, this.#width, this.#height)
    context.fillStyle = glow
    context.fillRect(0, 0, this.#width, this.#height)
    context.fillStyle = '#DCE6FF'

    for (const star of this.#stars) {
      context.globalAlpha = star.alpha * (0.75 + 0.25 * Math.sin(twinkle / 900 + star.phase))
      context.beginPath()
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2)
      context.fill()
    }

    context.globalAlpha = 1
  }

  #paintPath(body: number, color: string, toScreen: (point: Point) => Point) {
    const context = this.#context

    context.globalAlpha = this.#framing === 'preview' ? 0.22 : 0.16
    context.strokeStyle = color
    context.lineWidth = 1
    context.beginPath()

    for (let sample = 0; sample <= SAMPLES_PER_PERIOD; sample += 2) {
      context.lineTo(...toScreen(this.#at(sample, body)))
    }

    context.stroke()
    context.globalAlpha = 1
  }

  #paintTrail(body: number, color: string, sample: number, toScreen: (point: Point) => Point) {
    const context = this.#context
    const preview = this.#framing === 'preview'

    context.strokeStyle = color
    context.lineCap = 'round'

    for (let age = TRAIL_SAMPLES; age > 0; age -= TRAIL_CHUNK) {
      const freshness = 1 - age / TRAIL_SAMPLES

      context.globalAlpha = 0.08 + freshness * 0.85
      context.lineWidth = preview ? 1.2 + freshness * 1.4 : 1.6 + freshness * 2.4
      context.beginPath()

      for (let offset = 0; offset <= TRAIL_CHUNK; offset++) {
        const index = (sample - age + offset + SAMPLES_PER_PERIOD) % SAMPLES_PER_PERIOD
        context.lineTo(...toScreen(this.#at(index, body)))
      }

      context.stroke()
    }

    context.globalAlpha = 1
  }

  #paintBody(body: number, color: string, [x, y]: Point) {
    const context = this.#context
    const preview = this.#framing === 'preview'
    const radius = preview ? 9 : 16
    const glow = context.createRadialGradient(x, y, 0, x, y, radius)

    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(0.28, color)
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    context.fillStyle = glow
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()

    if (preview) return

    context.fillStyle = 'rgba(233, 238, 248, 0.85)'
    context.font = '500 11px ui-monospace, monospace'
    context.fillText(String(body + 1), x + 10, y - 10)
  }

  #at(sample: number, body: number): Point {
    const index = sample * 6 + body * 2

    return [this.#track.positions[index] ?? 0, this.#track.positions[index + 1] ?? 0]
  }
}

function trackFor(orbit: Orbit) {
  const cached = tracks.get(orbit.slug)

  if (cached) return cached

  const { positions } = traceOrbit(orbit.initial, orbit.period)
  const xs = positions.filter((_, index) => index % 2 === 0)
  const ys = positions.filter((_, index) => index % 2 === 1)

  const track = {
    positions,
    bounds: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
  }

  tracks.set(orbit.slug, track)

  return track
}

function starsFor(width: number, height: number): readonly Star[] {
  let seed = 7

  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647

    return seed / 2_147_483_647
  }

  return Array.from({ length: Math.round((width * height) / 2000) }, () => ({
    x: random() * width,
    y: random() * height,
    radius: random() * 1.1 + 0.2,
    alpha: random() * 0.6 + 0.15,
    phase: random() * 6,
  }))
}
