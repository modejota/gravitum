import type { Planet } from '@gravitum/physics/gravitation'

import { PLANET_COLORS } from '#/features/gravity/planet-colors.ts'

type PlanetSwatchProps = { planet: Pick<Planet, 'id'> }

export function PlanetSwatch({ planet }: PlanetSwatchProps) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0">
      <circle cx="6" cy="6" r="6" fill={PLANET_COLORS[planet.id]} />
    </svg>
  )
}
