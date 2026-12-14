import { EARTH, MOON, moonTest, surfaceGravity } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Fraction } from '#/features/book/fraction.tsx'
import { LEAD_TAG } from '#/features/book/lead-tag.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

const MEASURED_TAG = {
  value: (chunks: ReactNode) => (
    <span data-testid="moon-measured" className="font-heading italic">
      {chunks}
    </span>
  ),
}

const FALL_TOP = 78

const FALL_LENGTH = 100

const PANEL_X = { apple: 100, moon: 300 }

type MoonTestProps = { intro?: ReactNode }

export function MoonTest({ intro }: MoonTestProps) {
  const t = useTranslations('gravity.moonTest')
  const book = useTranslations('book')
  const bodies = useTranslations('bodies')
  const locale = useAppLocale()
  const format = (value: number, digits = 3) => formatQuantity(value, digits, locale)
  const { distanceInEarthRadii, predicted, measured } = moonTest()
  const appleFall = surfaceGravity(EARTH) / 2
  const moonFall = measured / 2
  const ratio = appleFall / moonFall
  const moonFallLength = (FALL_LENGTH * moonFall) / appleFall
  const appleFallText = t('appleFall', { fall: format(appleFall, 2) })
  const moonFallText = t('moonFall', { fall: format(moonFall * 1000, 2) })
  const ratioText = t('ratio', { ratio: format(ratio, 2) })
  const moonRadii = Math.round(distanceInEarthRadii)

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
      <div className="flex flex-col gap-6">
        {intro && <p className="text-lg leading-relaxed">{intro}</p>}
        <figure className="flex flex-col gap-3">
          <div className="plate-mark px-2 py-6 sm:px-4">
            <svg
              role="img"
              aria-label={t('label', {
                appleRadii: 1,
                appleFall: format(appleFall, 2),
                moonRadii,
                moonFall: format(moonFall * 1000, 2),
                ratio: format(ratio, 2),
              })}
              viewBox="0 0 400 250"
              className="mx-auto w-full max-w-lg"
              fill="none"
            >
              <path d="M200 20V190" stroke="var(--ink)" strokeWidth="0.7" strokeDasharray="3 4" />
              <g fill="var(--ink)" fontSize="19" textAnchor="middle">
                <text x={PANEL_X.apple} y="24" className="italic">
                  {t('apple')}
                </text>
                <text x={PANEL_X.apple} y="46">
                  {t('appleDistance', { radii: 1 })}
                </text>
                <text x={PANEL_X.moon} y="24" className="italic">
                  {bodies('moon')}
                </text>
                <text x={PANEL_X.moon} y="46">
                  {t('moonDistance', { radii: moonRadii })}
                </text>
              </g>
              <circle cx={PANEL_X.apple} cy="68" r="6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.2" />
              <circle cx={PANEL_X.moon} cy="68" r="4" fill="var(--ink)" />
              <path
                d={`M${PANEL_X.apple} ${FALL_TOP}V${FALL_TOP + FALL_LENGTH - 6}M${PANEL_X.apple - 4} ${FALL_TOP + FALL_LENGTH - 12}L${PANEL_X.apple} ${FALL_TOP + FALL_LENGTH - 4}L${PANEL_X.apple + 4} ${FALL_TOP + FALL_LENGTH - 12}`}
                stroke="var(--rubric)"
                strokeWidth="1.4"
              />
              <path
                d={`M${PANEL_X.moon - 6} ${FALL_TOP + moonFallLength}H${PANEL_X.moon + 6}`}
                stroke="var(--rubric)"
                strokeWidth="1.4"
              />
              <g fill="var(--ink)" fontSize="19">
                <text x={PANEL_X.apple + 12} y={FALL_TOP + FALL_LENGTH / 2 + 5}>
                  {appleFallText}
                </text>
                <text x={PANEL_X.moon + 12} y={FALL_TOP + moonFallLength + 5}>
                  {moonFallText}
                </text>
              </g>
              <path d="M24 196H376" stroke="var(--ink)" strokeWidth="0.7" />
              <g fill="var(--ink)" fontSize="19" textAnchor="middle">
                <text x="200" y="218" className="italic">
                  {t('second')}
                </text>
                <text x="200" y="241">
                  {ratioText}
                </text>
              </g>
            </svg>
          </div>
          <figcaption className="text-lg">
            <span className="font-heading text-rubric">{book('figure', { number: 6 })}.</span>{' '}
            <span className="italic">{t('caption')}</span>
          </figcaption>
        </figure>
      </div>

      <div className="flex flex-col gap-5 text-lg leading-relaxed">
        <p>{t.rich('prediction', LEAD_TAG)}</p>
        <p className="font-heading text-2xl italic">
          <span className="sr-only">
            {t('reading', {
              surface: format(surfaceGravity(EARTH)),
              distance: format(distanceInEarthRadii),
              predicted: format(predicted),
            })}
          </span>
          <span aria-hidden className="inline-flex items-center gap-3">
            <Fraction numerator={format(surfaceGravity(EARTH))} denominator={`${format(distanceInEarthRadii)}²`} />={' '}
            {format(predicted)} m/s²
          </span>
        </p>
        <p>
          {t.rich('measured', {
            ...LEAD_TAG,
            period: format(MOON.measuredPeriodDays),
            measured: format(measured),
            ...MEASURED_TAG,
          })}
        </p>
        <p className="border-y border-border py-4">{t('verdict')}</p>
      </div>
    </div>
  )
}
