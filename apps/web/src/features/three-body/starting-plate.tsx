import { useTranslations } from 'next-intl'

import { VectorArrow } from '#/features/book/vector-arrow.tsx'
import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import { OUTLINE_SIZE, type OrbitOutline } from '#/features/three-body/orbit-outline.ts'

const ZOOM = 3

const MARGIN = 14

function frameOf(outline: OrbitOutline) {
  const xs = [0, OUTLINE_SIZE, ...outline.starts.map((start, body) => start.x + (outline.launches[body]?.x ?? 0))]
  const ys = [0, OUTLINE_SIZE, ...outline.starts.map((start, body) => start.y + (outline.launches[body]?.y ?? 0))]
  const left = Math.min(...xs) * ZOOM - MARGIN
  const top = Math.min(...ys) * ZOOM - MARGIN
  const size = Math.max(Math.max(...xs) * ZOOM - left, Math.max(...ys) * ZOOM - top) + MARGIN

  return `${left} ${top} ${size} ${size}`
}

export function StartingPlate({ outline }: { outline: OrbitOutline }) {
  const t = useTranslations('threeBody')

  return (
    <figure className="flex flex-col gap-4">
      <div className="plate-mark p-5 sm:p-7">
        <svg aria-hidden viewBox={frameOf(outline)} className="aspect-square w-full" fill="none">
          <g transform={`scale(${ZOOM})`} opacity="0.35">
            {outline.paths.map((path, body) => (
              <path key={ORBIT_INKS[body]} d={path} stroke={ORBIT_INKS[body]} strokeWidth="0.4" />
            ))}
          </g>
          {outline.starts.map((start, body) => {
            const launch = outline.launches[body]
            const ink = ORBIT_INKS[body] ?? 'var(--ink)'

            return (
              <g key={ink}>
                {launch && (
                  <VectorArrow
                    fromX={start.x * ZOOM}
                    fromY={start.y * ZOOM}
                    toX={(start.x + launch.x) * ZOOM}
                    toY={(start.y + launch.y) * ZOOM}
                    color={ink}
                  />
                )}
                <circle cx={start.x * ZOOM} cy={start.y * ZOOM} r="6" fill={ink} />
                <text x={start.x * ZOOM + 9} y={start.y * ZOOM - 9} fontSize="15" fill={ink} className="font-heading">
                  {body + 1}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <figcaption className="max-w-[56ch] text-lg leading-snug">
        <span className="font-heading text-rubric">{t('plates.three')}.</span>{' '}
        <span className="italic">{t('detail.startingCaption')}</span>
      </figcaption>
    </figure>
  )
}
