import { EARTH, surfaceGravity } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { Chapter } from '#/features/book/chapter.tsx'
import { Definition } from '#/features/book/definition.tsx'
import { FigureCaption } from '#/features/book/figure-caption.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { MutualPull } from '#/features/gravity/mutual-pull.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { labTarget } from '#/features/labs/targets.ts'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

const STUDENT_MASS = 60

const STUDENT_PULL_ON_EARTH = STUDENT_MASS * surfaceGravity(EARTH)

export function ChapterOne() {
  const t = useTranslations('gravity.chapterOne')
  const chapters = useTranslations('chapters')
  const locale = useAppLocale()

  return (
    <Chapter id="chapter-1" numeral="I" title={chapters('chapter-1')}>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
        <div className="flex flex-col gap-6 text-lg leading-relaxed lg:sticky lg:top-8 lg:self-start">
          <Definition term={t('term')}>{t.rich('definition', BOOK_TAGS)}</Definition>
          <p>{t.rich('reaction', BOOK_TAGS)}</p>
          <p>{t.rich('acceleration', BOOK_TAGS)}</p>
          <p>{t('instruction')}</p>
        </div>
        <figure className="flex flex-col gap-3" data-tutor-target={labTarget('mutual-pull')}>
          <MutualPull />
          <FigureCaption number={1}>{t('caption')}</FigureCaption>
        </figure>
      </div>
      <Scholium title={t('scholiumTitle')}>
        {t('scholium', {
          mass: STUDENT_MASS,
          force: formatQuantity(STUDENT_PULL_ON_EARTH, 3, locale),
          acceleration: formatQuantity(STUDENT_PULL_ON_EARTH / EARTH.mass, 3, locale),
        })}
      </Scholium>
    </Chapter>
  )
}
