export const LAP_PLOT = { left: 64, right: 588, top: 14, bottom: 196 } as const

const LAP_POINTS = 360

export type ValueRange = { readonly low: number; readonly high: number }

export function plotLapX(fraction: number) {
  return LAP_PLOT.left + fraction * (LAP_PLOT.right - LAP_PLOT.left)
}

export function plotLapY({ low, high }: ValueRange, value: number) {
  const clamped = Math.min(high, Math.max(low, value))

  return LAP_PLOT.bottom - ((clamped - low) / (high - low)) * (LAP_PLOT.bottom - LAP_PLOT.top)
}

export function lapPath(range: ValueRange, values: Float64Array) {
  const points = Array.from({ length: LAP_POINTS + 1 }, (_, step) => {
    const fraction = step / LAP_POINTS
    const value = values[Math.round(fraction * (values.length - 1))] ?? 0

    return `${plotLapX(fraction).toFixed(1)} ${plotLapY(range, value).toFixed(1)}`
  })

  return `M${points.join('L')}`
}

export function lapCursor(time: number, period: number, length: number) {
  const fraction = (time % period) / period

  return {
    sample: Math.round(fraction * (length - 1)),
    cursor: plotLapX(fraction),
  }
}
