import { LAB_RANGES } from '@gravitum/contracts/tutor'
import { EARTH, fallTime, JUPITER, MARS, MOON, surfaceGravity } from '@gravitum/physics/gravitation'

import { clampTo, type ContractLabStateFor, type Lab, type Range, type SetLabAction } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import { formatQuantity } from '#/lib/format.ts'

export const DROP_HEIGHT = 2

const EARTH_GRAVITY = surfaceGravity(EARTH)

export const WORLDS = [EARTH, MOON, MARS, JUPITER].map(body => {
  const gravity = surfaceGravity(body)

  return { id: body.id, gravity, fallSeconds: fallTime(DROP_HEIGHT, gravity) }
})

export const MASS_RANGE = { ...LAB_RANGES.weightMass, step: 1 } as const satisfies Range

type WeightElsewhereState = ContractLabStateFor<'weight-elsewhere'>

type WeightElsewhereAction = SetLabAction<'weight-elsewhere'> | { readonly type: 'drop' }

function measureWeight({ mass }: WeightElsewhereState) {
  return {
    mass,
    worlds: WORLDS.map(world => ({
      id: world.id,
      gravity: world.gravity,
      weight: mass * world.gravity,
      feelsLikeKg: (mass * world.gravity) / EARTH_GRAVITY,
      fallSeconds: world.fallSeconds,
    })),
  }
}

export const weightElsewhere = {
  concept: 'mass',
  initial: { mass: 60, drops: 0 },
  reduce: (state: WeightElsewhereState, action: WeightElsewhereAction) => {
    if (action.type === 'drop') return { ...state, drops: state.drops + 1 }

    return { ...state, mass: clampTo(MASS_RANGE, action.params.mass ?? state.mass) }
  },
  measure: measureWeight,
  predict: predictWeightOnMars,
  experiment: { type: 'drop' },
} satisfies Lab<{
  state: WeightElsewhereState
  action: WeightElsewhereAction
  measurement: ReturnType<typeof measureWeight>
}>

export function predictWeightOnMars(): Prediction {
  const marsGravity = surfaceGravity(MARS)
  const share = marsGravity / EARTH_GRAVITY

  return {
    key: 'mars',
    correctValue: share > 1 ? 'more' : share < 1 ? 'less' : 'same',
    speak: ({ t, locale }) => ({
      prompt: t('weight.prompt'),
      choices: [
        { value: 'more', label: t('weight.choices.more') },
        { value: 'less', label: t('weight.choices.less') },
        { value: 'same', label: t('weight.choices.same') },
      ],
      explanation: t('weight.explanation', {
        mars: formatQuantity(marsGravity, 3, locale),
        earth: formatQuantity(EARTH_GRAVITY, 3, locale),
        share: formatQuantity(share * 100, 2, locale),
      }),
    }),
  }
}
