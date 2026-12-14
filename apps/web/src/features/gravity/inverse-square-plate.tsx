import { useTranslations } from 'next-intl'

const SOURCE = { x: 40, y: 150 }

const UNIT = 140

const FIRST_SIDE = 36

const DEPTH = 0.42

const SCREENS = [1, 2, 3] as const

const CORNERS = [
  [-1, -1],
  [-1, 1],
  [1, 1],
  [1, -1],
] as const

export function InverseSquarePlate() {
  const t = useTranslations('gravity.inverseSquare')

  return (
    <svg role="img" aria-label={t('label')} viewBox="0 0 560 300" className="w-full" fill="none">
      {CORNERS.map(([y, z]) => {
        const far = project(3, y * 3, z * 3)

        return (
          <path
            key={`${y}${z}`}
            d={`M${SOURCE.x} ${SOURCE.y}L${far.x} ${far.y}`}
            stroke="var(--ink)"
            strokeWidth="0.7"
            strokeDasharray="3 3"
          />
        )
      })}

      {SCREENS.map(distance => (
        <g key={distance}>
          <path d={gridPath(distance)} stroke="var(--ink)" strokeWidth="0.7" />
          <path
            d={outlinePath(distance)}
            stroke="var(--ink)"
            strokeWidth="1.4"
            fill="var(--rubric)"
            fillOpacity="0.08"
          />
          <text
            x={SOURCE.x + distance * UNIT}
            y={272}
            textAnchor="middle"
            fontSize="16"
            className="font-heading italic"
            fill="var(--ink)"
          >
            {distance === 1 ? 'd' : `${distance}d`}
          </text>
          <text
            x={SOURCE.x + distance * UNIT}
            y={292}
            textAnchor="middle"
            fontSize="13"
            className="italic"
            fill="var(--rubric)"
          >
            {t('squares', { count: distance ** 2 })}
          </text>
        </g>
      ))}

      <circle cx={SOURCE.x} cy={SOURCE.y} r="5" fill="var(--ink)" />
      <text x={SOURCE.x - 4} y={SOURCE.y - 14} fontSize="16" className="font-heading" fill="var(--ink)">
        S
      </text>
    </svg>
  )
}

function project(distance: number, y: number, z: number) {
  const half = FIRST_SIDE / 2

  return {
    x: SOURCE.x + distance * UNIT + z * half * DEPTH,
    y: SOURCE.y - y * half - z * half * DEPTH,
  }
}

function outlinePath(distance: number) {
  return `${CORNERS.map(([y, z], index) => {
    const point = project(distance, y * distance, z * distance)

    return `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
  }).join('')}Z`
}

function gridPath(distance: number) {
  const lines = Array.from({ length: distance - 1 }, (_, index) => {
    const offset = -distance + (2 * (index + 1) * distance) / distance
    const alongY = [project(distance, offset, -distance), project(distance, offset, distance)]
    const alongZ = [project(distance, -distance, offset), project(distance, distance, offset)]

    return [alongY, alongZ]
      .map(([from, to]) => `M${from?.x.toFixed(1)} ${from?.y.toFixed(1)}L${to?.x.toFixed(1)} ${to?.y.toFixed(1)}`)
      .join('')
  })

  return lines.join('')
}
