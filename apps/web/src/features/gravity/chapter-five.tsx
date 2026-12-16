import { PLANETS } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { Chapter } from '#/features/book/chapter.tsx'
import { DefinitionFormula, DefinitionPanel, DefinitionStatement } from '#/features/book/definition.tsx'
import { Formula } from '#/features/book/formula.tsx'
import { Fraction } from '#/features/book/fraction.tsx'
import { Plate } from '#/features/book/plate.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { KeplerTable } from '#/features/gravity/kepler-table.tsx'
import { LazySolarSystemModel } from '#/features/gravity/lazy-solar-system-model.tsx'
import { MoonTest } from '#/features/gravity/moon-test.tsx'
import { PlanetSwatch } from '#/features/gravity/planet-swatch.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'

export function ChapterFive() {
  const t = useTranslations('gravity.chapterFive')
  const book = useTranslations('book')
  const chapters = useTranslations('chapters')
  const bodies = useTranslations('bodies')

  return (
    <Chapter id="chapter-5" numeral="V" title={chapters('chapter-5')}>
      <MoonTest intro={t.rich('intro', BOOK_TAGS)} />

      <DefinitionPanel>
        <DefinitionStatement term={t('term')}>{t.rich('definition', BOOK_TAGS)}</DefinitionStatement>
        <DefinitionFormula>
          <Formula reading={t('reading')}>
            T² = <Fraction numerator="4π² a³" denominator="G M" />
          </Formula>
        </DefinitionFormula>
      </DefinitionPanel>
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <Plate figure={book('figure', { number: 7 })} caption={t('plate')}>
          <div className="mx-auto flex max-w-sm flex-col gap-4">
            <LazySolarSystemModel />
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-base italic">
              {PLANETS.map(planet => (
                <li key={planet.id} className="flex items-center gap-2">
                  <PlanetSwatch planet={planet} />
                  {bodies(planet.id)}
                </li>
              ))}
            </ul>
          </div>
        </Plate>
        <KeplerTable />
      </div>
      <Scholium title={t('scholiumTitle')}>{t.rich('scholium', BOOK_TAGS)}</Scholium>
    </Chapter>
  )
}
