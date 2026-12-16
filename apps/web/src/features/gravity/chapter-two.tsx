import { labTarget } from '@gravitum/contracts/tutor'
import { EARTH, G, gravitationalForce, surfaceGravity } from '@gravitum/physics/gravitation'
import { useLocale, useTranslations } from 'next-intl'

import { Chapter } from '#/features/book/chapter.tsx'
import { DefinitionFormula, DefinitionPanel, DefinitionStatement } from '#/features/book/definition.tsx'
import { FigureCaption } from '#/features/book/figure-caption.tsx'
import { Formula } from '#/features/book/formula.tsx'
import { Fraction } from '#/features/book/fraction.tsx'
import { Plate } from '#/features/book/plate.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { Term } from '#/features/book/term.tsx'
import { ForceLab } from '#/features/gravity/force-lab.tsx'
import { InverseSquarePlate } from '#/features/gravity/inverse-square-plate.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { SCENARIOS } from '#/features/labs/force-lab.ts'
import { formatQuantity } from '#/lib/format.ts'

const STUDENT_PULL = gravitationalForce(
  SCENARIOS.students.firstMass,
  SCENARIOS.students.secondMass,
  SCENARIOS.students.distance,
)

const MILLIGRAMS_PER_NEWTON = 1e6 / surfaceGravity(EARTH)

export function ChapterTwo() {
  const t = useTranslations('gravity.chapterTwo')
  const law = useTranslations('gravity.law')
  const book = useTranslations('book')
  const chapters = useTranslations('chapters')
  const locale = useLocale()

  return (
    <Chapter id="chapter-2" numeral="II" title={chapters('chapter-2')}>
      <DefinitionPanel>
        <DefinitionStatement term={t('term')}>{t.rich('definition', BOOK_TAGS)}</DefinitionStatement>
        <DefinitionFormula>
          <Formula reading={law('reading')}>
            F = G{' '}
            <Fraction
              numerator={
                <>
                  <Term tone="first">m₁</Term> <Term tone="second">m₂</Term>
                </>
              }
              denominator="d²"
            />
          </Formula>
        </DefinitionFormula>
      </DefinitionPanel>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
        <div className="flex max-w-[62ch] flex-col gap-5 text-lg leading-relaxed lg:sticky lg:top-8 lg:self-start">
          <h3 className="font-heading text-2xl">{t('whySquare')}</h3>
          <p>{t.rich('whySquareBody', BOOK_TAGS)}</p>
          <p>{law.rich('constant', { ...BOOK_TAGS, value: formatQuantity(G, 4, locale) })}</p>
        </div>
        <Plate figure={book('figure', { number: 2 })} caption={t('squareCaption')}>
          <InverseSquarePlate />
        </Plate>
      </div>

      <figure className="flex flex-col gap-4" data-tutor-target={labTarget('force-lab')}>
        <h3 className="font-heading text-2xl">{t('experiment')}</h3>
        <ForceLab />
        <FigureCaption number={3}>{t('experimentCaption')}</FigureCaption>
      </figure>

      <Scholium title={t('scholiumTitle')}>
        {t.rich('scholium', {
          ...BOOK_TAGS,
          force: formatQuantity(STUDENT_PULL, 3, locale),
          milligrams: formatQuantity(STUDENT_PULL * MILLIGRAMS_PER_NEWTON, 3, locale),
        })}
      </Scholium>
    </Chapter>
  )
}
