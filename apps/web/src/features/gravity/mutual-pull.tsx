'use client'

import { useTranslations } from 'next-intl'

import { RangeControl } from '#/features/book/range-control.tsx'
import { VectorArrow } from '#/features/book/vector-arrow.tsx'
import { useLab } from '#/features/labs/labs-context.ts'
import { MASS_RATIO_RANGE } from '#/features/labs/mutual-pull.ts'
import { Concealed, PredictionPrompt } from '#/features/labs/prediction-panel.tsx'
import { AskTutorButton } from '#/features/tutor/ask-tutor-button.tsx'

const LEFT = 150

const RIGHT = 450

const AXIS = 110

const FORCE_LENGTH = 90

const LONGEST_ACCELERATION = 120

export function MutualPull() {
  const t = useTranslations('gravity.mutualPull')
  const book = useTranslations('book')

  const {
    state: { ratio },
    dispatch,
  } = useLab('mutual-pull')

  const radiusA = 16
  const radiusB = 16 * Math.cbrt(ratio)
  const accelerationB = LONGEST_ACCELERATION / ratio

  return (
    <div className="flex flex-col gap-5">
      <Concealed labId="mutual-pull" cue>
        <svg role="img" aria-label={t('label', { ratio })} viewBox="0 62 600 148" className="w-full" fill="none">
          <path d={`M40 ${AXIS}H560`} stroke="var(--ink)" strokeWidth="0.6" strokeDasharray="3 4" />
          <circle cx={LEFT} cy={AXIS} r={radiusA} fill="var(--paper)" stroke="var(--body-first)" strokeWidth="2.2" />
          <circle cx={RIGHT} cy={AXIS} r={radiusB} fill="var(--paper)" stroke="var(--body-second)" strokeWidth="2.2" />
          <text
            x={LEFT}
            y={AXIS + 5}
            textAnchor="middle"
            fontSize="15"
            className="font-heading"
            fill="var(--body-first)"
          >
            A
          </text>
          <text
            x={RIGHT}
            y={AXIS + 5}
            textAnchor="middle"
            fontSize="15"
            className="font-heading"
            fill="var(--body-second)"
          >
            B
          </text>

          <VectorArrow
            fromX={LEFT + radiusA + 4}
            fromY={AXIS}
            toX={LEFT + radiusA + 4 + FORCE_LENGTH}
            toY={AXIS}
            color="var(--ink)"
          />
          <VectorArrow
            fromX={RIGHT - radiusB - 4}
            fromY={AXIS}
            toX={RIGHT - radiusB - 4 - FORCE_LENGTH}
            toY={AXIS}
            color="var(--ink)"
          />
          <text x={LEFT + radiusA + 8} y={AXIS - 12} fontSize="15" className="font-heading italic" fill="var(--ink)">
            F
          </text>
          <text x={RIGHT - radiusB - 20} y={AXIS - 12} fontSize="15" className="font-heading italic" fill="var(--ink)">
            F
          </text>

          <VectorArrow
            fromX={LEFT}
            fromY={AXIS + 62}
            toX={LEFT + LONGEST_ACCELERATION}
            toY={AXIS + 62}
            color="var(--rubric)"
          />
          <VectorArrow
            fromX={RIGHT}
            fromY={AXIS + 62}
            toX={RIGHT - accelerationB}
            toY={AXIS + 62}
            color="var(--rubric)"
          />
          <text x={LEFT} y={AXIS + 86} fontSize="14" className="font-heading italic" fill="var(--rubric)">
            {t('accelerationA')}
          </text>
          <text
            x={RIGHT}
            y={AXIS + 86}
            textAnchor="end"
            fontSize="14"
            className="font-heading italic"
            fill="var(--rubric)"
          >
            {t('accelerationB')}
          </text>
        </svg>
      </Concealed>

      <RangeControl
        label={t('mass')}
        valueText={`${ratio} ×`}
        {...MASS_RATIO_RANGE}
        value={ratio}
        onChange={value => dispatch({ type: 'set', params: { ratio: value } })}
      />
      <PredictionPrompt labId="mutual-pull" />
      <Concealed labId="mutual-pull">
        <p className="max-w-[62ch] text-lg leading-relaxed">{ratio === 1 ? t('noteEqual') : t('note', { ratio })}</p>
      </Concealed>
      <AskTutorButton question={t('ask')}>{book('askAboutThis')}</AskTutorButton>
    </div>
  )
}
