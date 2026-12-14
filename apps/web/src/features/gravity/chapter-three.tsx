import { EARTH, surfaceGravity } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { Chapter } from '#/features/book/chapter.tsx'
import { Definition } from '#/features/book/definition.tsx'
import { FigureCaption } from '#/features/book/figure-caption.tsx'
import { Formula } from '#/features/book/formula.tsx'
import { Fraction } from '#/features/book/fraction.tsx'
import { Term } from '#/features/book/term.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { WeightElsewhere } from '#/features/gravity/weight-elsewhere.tsx'
import { labTarget } from '#/features/labs/targets.ts'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

const PLANET_MASS = <Term tone="first">M</Term>

const KMH_PER_METRE_PER_SECOND = 3.6

export function ChapterThree() {
  const t = useTranslations('gravity.chapterThree')
  const chapters = useTranslations('chapters')
  const locale = useAppLocale()
  const gravity = surfaceGravity(EARTH)

  return (
    <Chapter id="chapter-3" numeral="III" title={chapters('chapter-3')}>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
        <div className="flex max-w-[62ch] flex-col gap-6 text-lg leading-relaxed">
          <Definition term={t('term')}>{t('definition')}</Definition>
          <p>{t.rich('surface', BOOK_TAGS)}</p>
          <Formula reading={t('reading')}>
            g = G <Fraction numerator={PLANET_MASS} denominator="R²" />
          </Formula>
        </div>
        <div className="flex max-w-[62ch] flex-col gap-5 text-lg leading-relaxed">
          <p>
            {t.rich('earth', {
              ...BOOK_TAGS,
              gravity: formatQuantity(gravity, 3, locale),
              kmh: formatQuantity(gravity * KMH_PER_METRE_PER_SECOND, 2, locale),
            })}
          </p>
          <p>{t.rich('mass', BOOK_TAGS)}</p>
        </div>
      </div>
      <figure className="flex flex-col gap-4" data-tutor-target={labTarget('weight-elsewhere')}>
        <h3 className="font-heading text-2xl">{t('experiment')}</h3>
        <WeightElsewhere />
        <FigureCaption number={4}>{t('experimentCaption')}</FigureCaption>
      </figure>
    </Chapter>
  )
}
