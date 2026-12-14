import { LAB_RANGES } from '@gravitum/contracts/tutor'

import { clampTo, type Lab, type Patch, type Range } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'

export const MASS_RATIO_RANGE = { ...LAB_RANGES.mutualPull, step: 1 } as const satisfies Range

export type MutualPullState = { readonly ratio: number }

export type MutualPullAction = { readonly type: 'set'; readonly params: Patch<MutualPullState> }

export type MutualPullMeasurement = {
  readonly massRatio: number
  readonly forceRatio: 1
  readonly accelerationRatio: number
}

export const mutualPull = {
  concept: 'mutual-attraction',
  initial: { ratio: 4 },
  reduce: (state, { params }) => ({ ratio: clampTo(MASS_RATIO_RANGE, params.ratio ?? state.ratio) }),
  measure: ({ ratio }) => ({ massRatio: ratio, forceRatio: 1, accelerationRatio: 1 / ratio }),
  predict: predictMutualPull,
} satisfies Lab<{ state: MutualPullState; action: MutualPullAction; measurement: MutualPullMeasurement }>

export function predictMutualPull({ ratio }: MutualPullState): Prediction {
  const { accelerationRatio } = mutualPull.measure({ ratio })

  return {
    key: `ratio-${ratio}`,
    correctValue: accelerationRatio < 1 ? 'a' : 'equal',
    speak: ({ t }) => ({
      prompt: ratio === 1 ? t('mutualPull.promptEqual') : t('mutualPull.prompt', { ratio }),
      choices: [
        { value: 'a', label: t('mutualPull.choices.a') },
        { value: 'b', label: t('mutualPull.choices.b') },
        { value: 'equal', label: t('mutualPull.choices.equal') },
      ],
      explanation: ratio === 1 ? t('mutualPull.explanationEqual') : t('mutualPull.explanation', { ratio }),
    }),
  }
}
