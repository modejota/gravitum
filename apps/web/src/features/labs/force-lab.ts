import { FORCE_LAB_SCENARIOS, LAB_RANGES } from '@gravitum/contracts/tutor'
import { EARTH, gravitationalForce, MOON } from '@gravitum/physics/gravitation'

import { clampTo, type Lab, type Patch, type Range } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import { formatQuantity } from '#/lib/format.ts'

type Scenario = {
  readonly firstMass: number
  readonly secondMass: number
  readonly distance: number
}

export type ScenarioId = (typeof FORCE_LAB_SCENARIOS)[number]

export const SCENARIOS = {
  students: { firstMass: 60, secondMass: 70, distance: 1 },
  apple: { firstMass: EARTH.mass, secondMass: 0.1, distance: EARTH.radius },
  moon: { firstMass: EARTH.mass, secondMass: MOON.mass, distance: MOON.semiMajorAxis },
} as const satisfies Record<ScenarioId, Scenario>

export const SCENARIO_IDS = FORCE_LAB_SCENARIOS

export const FACTOR_RANGE = { ...LAB_RANGES.forceFactor, step: 0.5 } as const satisfies Range

export type ForceLabState = {
  readonly scenario: ScenarioId
  readonly firstFactor: number
  readonly secondFactor: number
  readonly distanceFactor: number
}

export type ForceLabAction = { readonly type: 'set'; readonly params: Patch<ForceLabState> }

export type ForceLabMeasurement = {
  readonly firstMass: number
  readonly secondMass: number
  readonly distance: number
  readonly force: number
  readonly relativeForce: number
}

export const forceLab = {
  concept: 'inverse-square',
  initial: { scenario: 'students', firstFactor: 1, secondFactor: 1, distanceFactor: 1 },
  reduce: (state, { params }) => ({
    scenario: params.scenario ?? state.scenario,
    firstFactor: clampTo(FACTOR_RANGE, params.firstFactor ?? state.firstFactor),
    secondFactor: clampTo(FACTOR_RANGE, params.secondFactor ?? state.secondFactor),
    distanceFactor: clampTo(FACTOR_RANGE, params.distanceFactor ?? state.distanceFactor),
  }),
  measure: ({ scenario, firstFactor, secondFactor, distanceFactor }) => {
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
  },
  predict: predictForce,
} satisfies Lab<{ state: ForceLabState; action: ForceLabAction; measurement: ForceLabMeasurement }>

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
