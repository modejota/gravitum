import { labTarget } from '@gravitum/contracts/tutor'
import { escapeSpeed, MOON } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Chapter } from '#/features/book/chapter.tsx'
import { Definition, DefinitionFormula, DefinitionPanel, DefinitionStatement } from '#/features/book/definition.tsx'
import { FigureCaption } from '#/features/book/figure-caption.tsx'
import { Formula } from '#/features/book/formula.tsx'
import { Fraction } from '#/features/book/fraction.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { Term } from '#/features/book/term.tsx'
import { EnergyLab } from '#/features/gravity/energy-lab.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { EARTH_CIRCULAR_KMS, EARTH_ESCAPE_KMS, EARTH_SURFACE_POTENTIAL_MJ } from '#/features/labs/energy-lab.ts'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { Link } from '#/i18n/navigation.ts'
import { formatQuantity } from '#/lib/format.ts'

const BOOK_TWO_TAG = {
  bookTwo: (chunks: ReactNode) => (
    <Link href="/orbits" className="underline underline-offset-4 hover:text-rubric">
      {chunks}
    </Link>
  ),
}

const EARTH_SURFACE_ENERGY = Math.abs(EARTH_SURFACE_POTENTIAL_MJ)

const MOON_ESCAPE_KMS = escapeSpeed(MOON.mass, MOON.radius) / 1000

export function EnergyChapter() {
  const t = useTranslations('gravity.energy')
  const chapters = useTranslations('chapters')
  const locale = useAppLocale()

  return (
    <Chapter id="energy" numeral="VI" title={chapters('energy')}>
      <DefinitionPanel>
        <DefinitionStatement term={t('kineticTerm')}>{t.rich('kineticDefinition', BOOK_TAGS)}</DefinitionStatement>
        <DefinitionFormula>
          <Formula reading={t('kineticReading')}>
            <Term tone="kinetic">K</Term> = <Fraction numerator="1" denominator="2" /> <Term tone="second">m</Term> v²
          </Formula>
        </DefinitionFormula>
      </DefinitionPanel>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
        <div className="flex max-w-[62ch] flex-col gap-5 text-lg leading-relaxed">
          <h3 className="font-heading text-2xl">{t('farAway')}</h3>
          <p>{t.rich('potential', BOOK_TAGS)}</p>
          <Formula reading={t('potentialReading')}>
            U = −G{' '}
            <Fraction
              numerator={
                <>
                  <Term tone="first">M</Term> <Term tone="second">m</Term>
                </>
              }
              denominator="r"
            />
          </Formula>
          <p>{t('negative', { energy: formatQuantity(EARTH_SURFACE_ENERGY, 3, locale) })}</p>
        </div>
        <div className="flex max-w-[62ch] flex-col gap-5 text-lg leading-relaxed">
          <p>{t.rich('conserved', BOOK_TAGS)}</p>
          <Formula reading={t('totalReading')}>
            E = <Term tone="kinetic">K</Term> + U = {t('constant')}
          </Formula>
          <Definition term={t('boundTerm')}>{t('boundDefinition')}</Definition>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
        <div className="flex max-w-[62ch] flex-col gap-5 text-lg leading-relaxed">
          <h3 className="font-heading text-2xl">{t('escapeHeading')}</h3>
          <p>{t.rich('escapeLimit', BOOK_TAGS)}</p>
          <p>
            {t('escapeEarth', {
              escape: formatQuantity(EARTH_ESCAPE_KMS, 3, locale),
              circular: formatQuantity(EARTH_CIRCULAR_KMS, 2, locale),
            })}
          </p>
        </div>
        <div className="plate-mark flex justify-center px-6 py-10">
          <Formula reading={t('escapeReading')}>
            v ={' '}
            <span className="inline-flex items-center">
              √
              <span className="border-t-[1.5px] border-current pl-1">
                <Fraction
                  numerator={
                    <>
                      2 G <Term tone="first">M</Term>
                    </>
                  }
                  denominator="r"
                />
              </span>
            </span>
          </Formula>
        </div>
      </div>
      <figure data-tutor-target={labTarget('energy-lab')} className="flex flex-col gap-4">
        <h3 className="font-heading text-2xl">{t('experiment')}</h3>
        <EnergyLab />
        <FigureCaption number={8}>{t('experimentCaption')}</FigureCaption>
      </figure>
      <Scholium title={t('scholiumTitle')}>
        {t.rich('scholium', {
          moonEscape: formatQuantity(MOON_ESCAPE_KMS, 3, locale),
          earthEscape: formatQuantity(EARTH_ESCAPE_KMS, 3, locale),
          ...BOOK_TWO_TAG,
        })}
      </Scholium>
    </Chapter>
  )
}
