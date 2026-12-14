import { cellCentre, RETURN_MAP, type LaunchVelocity } from '@gravitum/physics/explorer'
import { ORBITS } from '@gravitum/physics/orbits'

const CLOSE = 0.01

const FAR = 1

const MARK = 7

export function paintReturnMap(canvas: HTMLCanvasElement, distances: Float32Array, at: LaunchVelocity) {
  const context = canvas.getContext('2d')

  if (!context) return

  const rect = canvas.getBoundingClientRect()
  const pixelRatio = Math.min(window.devicePixelRatio, 2)
  const size = Math.max(1, Math.min(rect.width, rect.height))
  const cell = size / RETURN_MAP.cells
  const styles = getComputedStyle(canvas)
  const ink = styles.getPropertyValue('--ink')
  const rubric = styles.getPropertyValue('--rubric')

  canvas.width = Math.round(rect.width * pixelRatio)
  canvas.height = Math.round(rect.height * pixelRatio)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.clearRect(0, 0, rect.width, rect.height)

  for (let row = 0; row < RETURN_MAP.cells; row++) {
    for (let column = 0; column < RETURN_MAP.cells; column++) {
      const distance = distances[row * RETURN_MAP.cells + column] ?? Number.NaN

      if (Number.isNaN(distance)) continue

      const collision = distance === Infinity

      context.fillStyle = collision ? rubric : ink
      context.globalAlpha = collision ? 0.35 : closeness(distance)
      context.fillRect(column * cell, (RETURN_MAP.cells - 1 - row) * cell, cell + 0.5, cell + 0.5)
    }
  }

  context.globalAlpha = 1
  context.lineWidth = 1.5
  context.strokeStyle = rubric

  for (const orbit of ORBITS) {
    const [first] = orbit.initial

    if (first.position.x === -1) mark(context, first.velocity, cell, size, 'circle')
  }

  context.strokeStyle = ink
  context.lineWidth = 2
  mark(context, at, cell, size, 'cross')
}

function closeness(distance: number) {
  const ratio = (Math.log10(FAR) - Math.log10(Math.max(distance, CLOSE))) / (Math.log10(FAR) - Math.log10(CLOSE))

  return 0.08 + 0.92 * Math.min(1, Math.max(0, ratio))
}

function mark(
  context: CanvasRenderingContext2D,
  velocity: LaunchVelocity,
  cell: number,
  size: number,
  shape: 'circle' | 'cross',
) {
  const x = (velocity.x / RETURN_MAP.fastest) * size
  const y = size - (velocity.y / RETURN_MAP.fastest) * size

  context.beginPath()

  if (shape === 'circle') {
    context.arc(x, y, MARK / 2, 0, Math.PI * 2)
  } else {
    context.moveTo(x - MARK, y)
    context.lineTo(x + MARK, y)
    context.moveTo(x, y - MARK)
    context.lineTo(x, y + MARK)
  }

  context.stroke()
}

export function velocityAt(canvas: HTMLCanvasElement, clientX: number, clientY: number): LaunchVelocity {
  const rect = canvas.getBoundingClientRect()
  const size = Math.min(rect.width, rect.height)

  const column = Math.min(
    RETURN_MAP.cells - 1,
    Math.max(0, Math.floor(((clientX - rect.left) / size) * RETURN_MAP.cells)),
  )

  const row = Math.min(
    RETURN_MAP.cells - 1,
    Math.max(0, Math.floor(((rect.bottom - clientY) / size) * RETURN_MAP.cells)),
  )

  return { x: cellCentre(column), y: cellCentre(row) }
}
