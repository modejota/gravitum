import { PLANETS } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { PlanetSwatch } from '#/features/gravity/planet-swatch.tsx'

export function PlanetLegend() {
  const bodies = useTranslations('bodies')

  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-base italic">
      {PLANETS.map(planet => (
        <li key={planet.id} className="flex items-center gap-2">
          <PlanetSwatch planet={planet} />
          {bodies(planet.id)}
        </li>
      ))}
    </ul>
  )
}
