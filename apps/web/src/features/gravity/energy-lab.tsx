'use client'

import { useTranslations } from 'next-intl'

import { LEAD_TAG } from '#/features/book/lead-tag.tsx'
import { RangeControl } from '#/features/book/range-control.tsx'
import {
  EARTH_CIRCULAR_KMS,
  EARTH_ESCAPE_KMS,
  EARTH_SURFACE_POTENTIAL_MJ,
  ENERGY_SPEED_RANGE,
} from '#/features/labs/energy-lab.ts'
import { useLab } from '#/features/labs/labs-context.ts'
import { Concealed, PredictionPrompt } from '#/features/labs/prediction-panel.tsx'
import { AskTutorButton } from '#/features/tutor/ask-tutor-button.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

const TOP_ENERGY = 90

const BOTTOM_ENERGY = -70

const PLOT = { top: 30, bottom: 215 }

const PIXELS_PER_ENERGY = (PLOT.bottom - PLOT.top) / (TOP_ENERGY - BOTTOM_ENERGY)

const ZERO_Y = PLOT.top + TOP_ENERGY * PIXELS_PER_ENERGY

const BAR_WIDTH = 90

function bar(value: number) {
  const height = Math.abs(value) * PIXELS_PER_ENERGY

  return { y: value >= 0 ? ZERO_Y - height : ZERO_Y, height }
}

export function EnergyLab() {
  const t = useTranslations('gravity.energyLab')
  const book = useTranslations('book')
  const locale = useAppLocale()
  const { state, measurement, dispatch } = useLab('energy-lab')
  const { speed } = state
  const { kineticMJPerKg: kinetic, totalMJPerKg: total, free } = measurement

  const format = (value: number, digits = 3) => formatQuantity(value, digits, locale)

  const verdict = t(free ? 'free' : 'bound', { speed: format(speed) })

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <Concealed labId="energy-lab" cue>
        <div className="plate-mark self-start p-6 sm:p-8">
          <svg
            role="img"
            aria-label={t('label', {
              speed: format(speed),
              kinetic: format(kinetic),
              potential: format(EARTH_SURFACE_POTENTIAL_MJ),
              total: format(total),
            })}
            viewBox="0 0 400 250"
            className="w-full"
            fill="none"
          >
            <path d={`M22 ${ZERO_Y}H392`} stroke="var(--ink)" strokeWidth="1" />
            <text x="6" y={ZERO_Y + 5} fontSize="15" className="italic" fill="var(--ink)">
              0
            </text>
            <rect x="42" width={BAR_WIDTH} {...bar(kinetic)} fill="var(--rubric)" />
            <rect
              x="162"
              width={BAR_WIDTH}
              {...bar(EARTH_SURFACE_POTENTIAL_MJ)}
              fill="var(--paper)"
              stroke="var(--ink)"
              strokeWidth="1.4"
            />
            <rect
              x="282"
              width={BAR_WIDTH}
              {...bar(total)}
              fill={free ? 'var(--rubric)' : 'none'}
              fillOpacity="0.25"
              stroke="var(--ink)"
              strokeWidth="1.4"
              strokeDasharray="6 4"
            />
            <text x="87" y="242" textAnchor="middle" fontSize="16" fill="var(--ink)">
              {t('kinetic')}
            </text>
            <text x="207" y="242" textAnchor="middle" fontSize="16" fill="var(--ink)">
              {t('potential')}
            </text>
            <text x="327" y="242" textAnchor="middle" fontSize="16" className="italic" fill="var(--ink)">
              {t('total')}
            </text>
          </svg>
        </div>
      </Concealed>

      <div className="flex flex-col gap-6">
        <RangeControl
          label={t('speed')}
          valueText={`${format(speed)} km/s`}
          {...ENERGY_SPEED_RANGE}
          value={speed}
          onChange={value => dispatch({ type: 'set', params: { speed: value } })}
        />
        <PredictionPrompt labId="energy-lab" />
        <Concealed labId="energy-lab">
          <div className="flex flex-col gap-6">
            <dl className="grid grid-cols-3 gap-2 text-base tabular-nums">
              <div>
                <dt className="text-rubric">{t('kinetic')}</dt>
                <dd>{format(kinetic)} MJ/kg</dd>
              </div>
              <div>
                <dt>{t('potential')}</dt>
                <dd>{format(EARTH_SURFACE_POTENTIAL_MJ)} MJ/kg</dd>
              </div>
              <div>
                <dt className="italic">{t('total')}</dt>
                <dd>{format(total)} MJ/kg</dd>
              </div>
            </dl>
            <p data-testid="energy-verdict" className="border-y border-border py-5 font-heading text-2xl leading-snug">
              {verdict}
            </p>
          </div>
        </Concealed>
        <ul className="flex flex-col gap-2 text-lg leading-relaxed">
          <li>{t.rich('circular', { ...LEAD_TAG, circular: format(EARTH_CIRCULAR_KMS, 2) })}</li>
          <li>{t.rich('escape', { ...LEAD_TAG, escape: format(EARTH_ESCAPE_KMS) })}</li>
        </ul>
        <AskTutorButton question={t('ask')}>{book('askAboutThis')}</AskTutorButton>
      </div>
    </div>
  )
}
