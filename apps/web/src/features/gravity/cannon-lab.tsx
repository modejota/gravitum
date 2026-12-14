'use client'

import type { Locale } from '@gravitum/contracts/locale'
import { MOUNTAIN_TOP, PLANET_RADIUS } from '@gravitum/physics/cannon'
import { useTranslations } from 'next-intl'

import { LEAD_TAG } from '#/features/book/lead-tag.tsx'
import { RangeControl } from '#/features/book/range-control.tsx'
import { analyzeCannon, CIRCULAR_KMS, ESCAPE_KMS, MOUNTAIN_KM, SPEED_RANGE } from '#/features/labs/cannon-lab.ts'
import type { CannonLabMeasurement } from '#/features/labs/cannon-lab.ts'
import { useLab } from '#/features/labs/labs-context.ts'
import { Concealed, PredictionPrompt } from '#/features/labs/prediction-panel.tsx'
import { AskTutorButton } from '#/features/tutor/ask-tutor-button.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import type { Translator } from '#/i18n/translator.ts'
import { formatQuantity } from '#/lib/format.ts'

const LEAVING_REACH = 3

const RETURN_DELAY = { animationDelay: '1.2s' }

type Point = { readonly x: number; readonly y: number }

export function CannonLab() {
  const t = useTranslations('gravity.cannonLab')
  const book = useTranslations('book')
  const locale = useAppLocale()
  const { state, dispatch } = useLab('cannon-lab')
  const { speed } = state
  const { shot, measurement } = analyzeCannon(state)
  const leaves = shot.outcome === 'returns' || shot.outcome === 'escapes'
  const reach = leaves ? LEAVING_REACH : Math.max(1.45, ...shot.path.map(point => Math.hypot(point.x, point.y) * 1.08))
  const landing = shot.outcome === 'lands' ? shot.path.at(-1) : { x: 0, y: MOUNTAIN_TOP }
  const description = describe(measurement, t, locale)

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
      <Concealed labId="cannon-lab" cue>
        <figure className="plate-mark p-6 sm:p-8">
          <svg
            role="img"
            aria-label={description}
            viewBox={`${-reach} ${-reach} ${2 * reach} ${2 * reach}`}
            className="aspect-square w-full"
            fill="none"
          >
            <circle r={PLANET_RADIUS} fill="var(--paper)" stroke="var(--ink)" strokeWidth={0.012} />
            <path
              d={`M-0.09 ${-PLANET_RADIUS + 0.01}L0 ${-MOUNTAIN_TOP}L0.09 ${-PLANET_RADIUS + 0.01}`}
              fill="var(--paper)"
              stroke="var(--ink)"
              strokeWidth={0.01}
            />
            <path
              key={speed}
              d={traceOf(shot.path)}
              pathLength="1"
              className="engraved-stroke requested-motion"
              stroke={shot.outcome === 'lands' ? 'var(--ink)' : 'var(--rubric)'}
              strokeWidth={0.014}
            />
            {shot.outcome === 'returns' && (
              <path
                key={`return-${speed}`}
                d={traceOf(shot.path.map(point => ({ x: -point.x, y: point.y })).toReversed())}
                pathLength="1"
                style={RETURN_DELAY}
                className="engraved-stroke requested-motion"
                stroke="var(--rubric)"
                strokeWidth={0.014}
              />
            )}
            {landing && <circle cx={landing.x} cy={-landing.y} r={0.035} fill="var(--rubric)" />}
          </svg>
        </figure>
      </Concealed>

      <div className="flex flex-col gap-6">
        <RangeControl
          label={t('speed')}
          valueText={`${formatQuantity(speed, 3, locale)} km/s`}
          {...SPEED_RANGE}
          value={speed}
          onChange={value => dispatch({ type: 'set', params: { speed: value } })}
        />
        <PredictionPrompt labId="cannon-lab" />
        <Concealed labId="cannon-lab">
          <p data-testid="cannon-outcome" className="border-y border-border py-5 font-heading text-2xl leading-snug">
            {description}
          </p>
          <ul className="flex flex-col gap-2 text-lg leading-relaxed">
            <li>{t.rich('circular', { ...LEAD_TAG, circular: formatQuantity(CIRCULAR_KMS, 2, locale) })}</li>
            <li>
              {t.rich('elliptical', {
                ...LEAD_TAG,
                circular: formatQuantity(CIRCULAR_KMS, 2, locale),
                escape: formatQuantity(ESCAPE_KMS, 3, locale),
              })}
            </li>
            <li>{t.rich('escape', { ...LEAD_TAG, escape: formatQuantity(ESCAPE_KMS, 3, locale) })}</li>
          </ul>
          <p className="text-base text-muted-foreground italic">
            {t('note', { height: formatQuantity(MOUNTAIN_KM, 3, locale) })}
          </p>
        </Concealed>
        <AskTutorButton question={t('ask')}>{book('askAboutThis')}</AskTutorButton>
      </div>
    </div>
  )
}

function traceOf(points: readonly Point[]) {
  return `M${points.map(point => `${point.x.toFixed(4)} ${(-point.y).toFixed(4)}`).join('L')}`
}

function describe(measurement: CannonLabMeasurement, t: Translator<'gravity.cannonLab'>, locale: Locale) {
  const speed = formatQuantity(measurement.speedKmPerSecond, 3, locale)

  if (measurement.outcome === 'returns') {
    return t('returns', { speed, altitude: formatQuantity(measurement.apogeeAltitudeKm, 3, locale) })
  }

  if (measurement.outcome === 'lands') {
    return t('lands', { speed, distance: formatQuantity(measurement.landingDistanceKm, 3, locale) })
  }

  return t(measurement.outcome, { speed })
}
