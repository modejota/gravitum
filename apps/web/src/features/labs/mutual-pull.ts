import { LAB_RANGES } from '@gravitum/contracts/tutor'

import { clampTo, type ContractLabStateFor, type Lab, type Range, type SetLabAction } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'

export const MASS_RATIO_RANGE = { ...LAB_RANGES.mutualPull, step: 1 } as const satisfies Range

type MutualPullState = ContractLabStateFor<'mutual-pull'>

type MutualPullAction = SetLabAction<'mutual-pull'>

function measureMutualPull({ ratio }: MutualPullState) {
  return { massRatio: ratio, forceRatio: 1 as const, accelerationRatio: 1 / ratio }
}

export const mutualPull = {
  concept: 'mutual-attraction',
  initial: { ratio: 4 },
  reduce: (state: MutualPullState, { params }: MutualPullAction) => ({
    ratio: clampTo(MASS_RATIO_RANGE, params.ratio ?? state.ratio),
  }),
  measure: measureMutualPull,
  predict: predictMutualPull,
} satisfies Lab<{
  state: MutualPullState
  action: MutualPullAction
  measurement: ReturnType<typeof measureMutualPull>
}>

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
