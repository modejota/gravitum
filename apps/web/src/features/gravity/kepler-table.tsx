import { ASTRONOMICAL_UNIT, orbitalPeriodDays, PLANETS, SUN } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { PlanetSwatch } from '#/features/gravity/planet-swatch.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

export function KeplerTable() {
  const t = useTranslations('gravity.kepler')
  const bodies = useTranslations('bodies')
  const locale = useAppLocale()

  return (
    <table className="w-full text-left text-lg">
      <caption className="mb-3 text-left text-base text-muted-foreground italic">{t('caption')}</caption>
      <thead>
        <tr className="border-b border-ink text-base text-muted-foreground">
          <th scope="col" className="py-2 font-normal">
            {t('planet')}
          </th>
          <th scope="col" className="py-2 pl-3 text-right align-bottom font-normal">
            {t('distance')}
          </th>
          <th scope="col" className="py-2 pl-3 text-right align-bottom font-normal">
            {t('calculated')}
          </th>
          <th scope="col" className="py-2 pl-3 text-right align-bottom font-normal">
            {t('measured')}
          </th>
        </tr>
      </thead>
      <tbody>
        {PLANETS.map(planet => (
          <tr key={planet.id} className="border-b border-border">
            <th scope="row" className="py-2.5 font-normal italic">
              <span className="flex items-center gap-2.5">
                <PlanetSwatch planet={planet} />
                {bodies(planet.id)}
              </span>
            </th>
            <td className="py-2.5 text-right">{formatQuantity(planet.semiMajorAxis / ASTRONOMICAL_UNIT, 3, locale)}</td>
            <td className="py-2.5 text-right">
              {formatQuantity(orbitalPeriodDays(planet.semiMajorAxis, SUN.mass), 4, locale)}
            </td>
            <td className="py-2.5 text-right">{formatQuantity(planet.measuredPeriodDays, 4, locale)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
