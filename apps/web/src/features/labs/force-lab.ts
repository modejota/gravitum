import { LAB_RANGES } from '@gravitum/contracts/tutor'
import { EARTH, gravitationalForce, MOON } from '@gravitum/physics/gravitation'

import { clampTo, type ContractLabStateFor, type Lab, type Range, type SetLabAction } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import { formatQuantity } from '#/lib/format.ts'

type ForceLabState = ContractLabStateFor<'force-lab'>

type ForceLabAction = SetLabAction<'force-lab'>

type Scenario = {
  readonly firstMass: number
  readonly secondMass: number
  readonly distance: number
}

export const SCENARIOS = {
  students: { firstMass: 60, secondMass: 70, distance: 1 },
  apple: { firstMass: EARTH.mass, secondMass: 0.1, distance: EARTH.radius },
  moon: { firstMass: EARTH.mass, secondMass: MOON.mass, distance: MOON.semiMajorAxis },
} as const satisfies Record<ForceLabState['scenario'], Scenario>

export const FACTOR_RANGE = { ...LAB_RANGES.forceFactor, step: 0.5 } as const satisfies Range

function measureForce({ scenario, firstFactor, secondFactor, distanceFactor }: ForceLabState) {
  const { distance } = SCENARIOS[scenario]
  const firstMass = SCENARIOS[scenario].firstMass * firstFactor
  const secondMass = SCENARIOS[scenario].secondMass * secondFactor
  const scaledDistance = distance * distanceFactor

  return {
    firstMass,
    secondMass,
    distance: scaledDistance,
    force: gravitationalForce(firstMass, secondMass, scaledDistance),
    relativeForce: (firstFactor * secondFactor) / distanceFactor ** 2,
  }
}

export const forceLab = {
  concept: 'inverse-square',
  initial: { scenario: 'students', firstFactor: 1, secondFactor: 1, distanceFactor: 1 },
  reduce: (state: ForceLabState, { params }: ForceLabAction) => ({
    scenario: params.scenario ?? state.scenario,
    firstFactor: clampTo(FACTOR_RANGE, params.firstFactor ?? state.firstFactor),
    secondFactor: clampTo(FACTOR_RANGE, params.secondFactor ?? state.secondFactor),
    distanceFactor: clampTo(FACTOR_RANGE, params.distanceFactor ?? state.distanceFactor),
  }),
  measure: measureForce,
  predict: predictForce,
} satisfies Lab<{ state: ForceLabState; action: ForceLabAction; measurement: ReturnType<typeof measureForce> }>

export function predictForce(state: ForceLabState): Prediction | undefined {
  const { firstFactor, secondFactor, distanceFactor } = state

  if (firstFactor === 1 && secondFactor === 1 && distanceFactor === 1) return undefined

  const { relativeForce } = forceLab.measure(state)

  const values = [...new Set([relativeForce, 1, relativeForce * 2, relativeForce / 2, relativeForce * 4])]
    .slice(0, 4)
    .toSorted((a, b) => a - b)

  return {
    key: `${firstFactor}|${secondFactor}|${distanceFactor}`,
    correctValue: String(relativeForce),
    speak: ({ t, locale }) => {
      const format = (value: number) => formatQuantity(value, 3, locale)

      return {
        prompt: t('forceLab.prompt', {
          first: t(`scenarios.${state.scenario}.first`),
          firstFactor: format(firstFactor),
          second: t(`scenarios.${state.scenario}.second`),
          secondFactor: format(secondFactor),
          distanceFactor: format(distanceFactor),
        }),
        choices: values.map(value => ({ value: String(value), label: t('forceLab.choice', { value: format(value) }) })),
        explanation: t('forceLab.explanation', {
          first: format(firstFactor),
          second: format(secondFactor),
          distance: format(distanceFactor),
          result: format(relativeForce),
        }),
      }
    },
  }
}
