import { EARTH, surfaceGravity } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { Chapter } from '#/features/book/chapter.tsx'
import { Definition } from '#/features/book/definition.tsx'
import { FigureCaption } from '#/features/book/figure-caption.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { CannonLab } from '#/features/gravity/cannon-lab.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { labTarget } from '#/features/labs/targets.ts'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

const ISS_ALTITUDE = 4.08e5

const ISS_GRAVITY = surfaceGravity({ ...EARTH, radius: EARTH.radius + ISS_ALTITUDE })

export function ChapterFour() {
  const t = useTranslations('gravity.chapterFour')
  const chapters = useTranslations('chapters')
  const locale = useAppLocale()

  return (
    <Chapter id="chapter-4" numeral="IV" title={chapters('chapter-4')}>
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <Definition term={t('term')}>{t('definition')}</Definition>
        <p className="max-w-[62ch] text-lg leading-relaxed">{t.rich('cannon', BOOK_TAGS)}</p>
      </div>
      <figure className="flex flex-col gap-4" data-tutor-target={labTarget('cannon-lab')}>
        <h3 className="font-heading text-2xl">{t('experiment')}</h3>
        <CannonLab />
        <FigureCaption number={5}>{t('experimentCaption')}</FigureCaption>
      </figure>
      <Scholium title={t('scholiumTitle')}>
        {t('scholium', {
          altitude: formatQuantity(ISS_ALTITUDE / 1000, 3, locale),
          gravity: formatQuantity(ISS_GRAVITY, 3, locale),
          percent: Math.round((ISS_GRAVITY / surfaceGravity(EARTH)) * 100),
        })}
      </Scholium>
    </Chapter>
  )
}
