type VectorArrowProps = { fromX: number; fromY: number; toX: number; toY: number; color: string; width?: number }

const HEAD = 9

export function VectorArrow({ fromX, fromY, toX, toY, color, width = 2 }: VectorArrowProps) {
  const from = { x: fromX, y: fromY }
  const to = { x: toX, y: toY }
  const length = Math.hypot(to.x - from.x, to.y - from.y)

  if (length < 1) return null

  const unit = { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
  const base = { x: to.x - unit.x * HEAD, y: to.y - unit.y * HEAD }
  const side = { x: -unit.y * (HEAD / 2), y: unit.x * (HEAD / 2) }

  return (
    <g>
      <path d={`M${from.x} ${from.y}L${base.x} ${base.y}`} stroke={color} strokeWidth={width} />
      <path
        d={`M${to.x} ${to.y}L${base.x + side.x} ${base.y + side.y}L${base.x - side.x} ${base.y - side.y}Z`}
        fill={color}
      />
    </g>
  )
}
