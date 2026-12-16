'use client'

import { FORCE_LAB_SCENARIOS } from '@gravitum/contracts/tutor'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { RangeControl } from '#/features/book/range-control.tsx'
import { Term } from '#/features/book/term.tsx'
import { FACTOR_RANGE } from '#/features/labs/force-lab.ts'
import { useLab } from '#/features/labs/labs-context.ts'
import { Concealed, PredictionPrompt } from '#/features/labs/prediction-panel.tsx'
import { AskTutorButton } from '#/features/tutor/ask-tutor-button.tsx'
import { formatQuantity } from '#/lib/format.ts'

const PLOT = { left: 48, right: 584, top: 16, bottom: 196 }

const { min: MIN_FACTOR, max: MAX_FACTOR } = FACTOR_RANGE

const MAX_RELATIVE_FORCE = 1 / MIN_FACTOR ** 2

const CURVE = Array.from({ length: 141 }, (_, index) => {
  const factor = MIN_FACTOR + (index / 140) * (MAX_FACTOR - MIN_FACTOR)

  return `${index === 0 ? 'M' : 'L'}${plotX(factor).toFixed(1)} ${plotY(1 / factor ** 2).toFixed(1)}`
}).join('')

const MARKS = [1, 2, 3, 4] as const

export function ForceLab() {
  const t = useTranslations('gravity.forceLab')
  const labs = useTranslations('labs')
  const book = useTranslations('book')
  const locale = useLocale()
  const { state, measurement, dispatch } = useLab('force-lab')
  const { scenario: scenarioId, firstFactor, secondFactor, distanceFactor } = state
  const { force, relativeForce: relative } = measurement
  const format = (value: number) => formatQuantity(value, 3, locale)

  const scenarioChoices = useMemo(
    () => FORCE_LAB_SCENARIOS.map(id => ({ value: id, label: labs(`scenarios.${id}.label`) })),
    [labs],
  )

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
      <div className="flex flex-col gap-7">
        <ChoiceGroup
          legend={t('scenario')}
          name="force-scenario"
          choices={scenarioChoices}
          value={scenarioId}
          onChange={id => dispatch({ type: 'set', params: { scenario: id } })}
        />

        <RangeControl
          label={
            <>
              {t('massOf', { name: labs(`scenarios.${scenarioId}.first`) })} <Term tone="first">m₁</Term>
            </>
          }
          valueText={`× ${format(firstFactor)}`}
          {...FACTOR_RANGE}
          value={firstFactor}
          onChange={value => dispatch({ type: 'set', params: { firstFactor: value } })}
        />
        <RangeControl
          label={
            <>
              {t('massOf', { name: labs(`scenarios.${scenarioId}.second`) })} <Term tone="second">m₂</Term>
            </>
          }
          valueText={`× ${format(secondFactor)}`}
          {...FACTOR_RANGE}
          value={secondFactor}
          onChange={value => dispatch({ type: 'set', params: { secondFactor: value } })}
        />
        <RangeControl
          label={t('distance')}
          valueText={`× ${format(distanceFactor)}`}
          {...FACTOR_RANGE}
          value={distanceFactor}
          onChange={value => dispatch({ type: 'set', params: { distanceFactor: value } })}
        />
        <PredictionPrompt labId="force-lab" />
        <AskTutorButton question={t('ask')}>{book('askAboutThis')}</AskTutorButton>
      </div>

      <Concealed labId="force-lab" cue>
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 border-y border-border py-5">
            <dt className="text-muted-foreground">{t('force')}</dt>
            <dd data-testid="force-value" className="text-right font-heading text-2xl italic">
              {format(force)} N
            </dd>
            <dt className="text-muted-foreground">{t('relative')}</dt>
            <dd className="text-right font-heading text-2xl italic">× {format(relative)}</dd>
          </dl>

          <figure className="flex flex-col gap-3">
            <svg
              role="img"
              aria-label={t('curve', { distance: format(distanceFactor), force: format(1 / distanceFactor ** 2) })}
              viewBox="0 0 600 244"
              className="w-full"
              fill="none"
            >
              <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.bottom}H${PLOT.right}`} stroke="var(--ink)" strokeWidth="1" />
              {MARKS.map(mark => (
                <g key={mark}>
                  <path
                    d={`M${plotX(mark)} ${PLOT.bottom}V${plotY(1 / mark ** 2)}`}
                    stroke="var(--ink)"
                    strokeWidth="0.6"
                    strokeDasharray="2 3"
                  />
                  <text x={plotX(mark)} y={PLOT.bottom + 18} textAnchor="middle" fontSize="16" fill="var(--ink)">
                    {mark} d
                  </text>
                  <text
                    x={plotX(mark)}
                    y={plotY(1 / mark ** 2) - 10}
                    textAnchor="middle"
                    fontSize="16"
                    className="italic"
                    fill="var(--ink)"
                  >
                    {mark === 1 ? 'F' : `F/${mark ** 2}`}
                  </text>
                </g>
              ))}
              <path d={CURVE} stroke="var(--ink)" strokeWidth="1.6" />
              <circle
                cx={plotX(distanceFactor)}
                cy={plotY(1 / distanceFactor ** 2)}
                r="6"
                fill="var(--rubric)"
                stroke="var(--ink)"
              />
              <text
                x={PLOT.left - 8}
                y={PLOT.top + 4}
                textAnchor="end"
                fontSize="16"
                className="italic"
                fill="var(--ink)"
              >
                F
              </text>
              <text
                x={PLOT.right}
                y={PLOT.bottom + 34}
                textAnchor="end"
                fontSize="16"
                className="italic"
                fill="var(--ink)"
              >
                {t('axis')}
              </text>
            </svg>
            <figcaption className="text-base text-muted-foreground italic">{t('caption')}</figcaption>
          </figure>
        </div>
      </Concealed>
    </div>
  )
}

function plotX(factor: number) {
  return PLOT.left + ((factor - MIN_FACTOR) / (MAX_FACTOR - MIN_FACTOR)) * (PLOT.right - PLOT.left)
}

function plotY(relativeForce: number) {
  return PLOT.bottom - (relativeForce / MAX_RELATIVE_FORCE) * (PLOT.bottom - PLOT.top)
}
