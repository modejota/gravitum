import { LAB_RANGES } from '@gravitum/contracts/tutor'
import { circularSpeed, EARTH, escapeSpeed, kineticEnergy, potentialEnergy } from '@gravitum/physics/gravitation'

import { clampTo, type Lab, type Patch, type Range } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import { formatQuantity } from '#/lib/format.ts'

const MEGA = 1e6

const KILO = 1000

export const EARTH_CIRCULAR_KMS = circularSpeed(EARTH.mass, EARTH.radius) / KILO

export const EARTH_ESCAPE_KMS = escapeSpeed(EARTH.mass, EARTH.radius) / KILO

export const EARTH_SURFACE_POTENTIAL_MJ = potentialEnergy(EARTH.mass, 1, EARTH.radius) / MEGA

export const ENERGY_SPEED_RANGE = { ...LAB_RANGES.energySpeed, step: 0.1 } as const satisfies Range

export type EnergyLabState = { readonly speed: number }

export type EnergyLabAction = { readonly type: 'set'; readonly params: Patch<EnergyLabState> }

export type EnergyLabMeasurement = {
  readonly speedKmPerSecond: number
  readonly kineticMJPerKg: number
  readonly potentialMJPerKg: number
  readonly totalMJPerKg: number
  readonly free: boolean
}

function measureEnergy({ speed }: EnergyLabState): EnergyLabMeasurement {
  const kineticMJPerKg = kineticEnergy(1, speed * KILO) / MEGA
  const totalMJPerKg = kineticMJPerKg + EARTH_SURFACE_POTENTIAL_MJ

  return {
    speedKmPerSecond: speed,
    kineticMJPerKg,
    potentialMJPerKg: EARTH_SURFACE_POTENTIAL_MJ,
    totalMJPerKg,
    free: totalMJPerKg >= 0,
  }
}

export function predictEnergy(state: EnergyLabState): Prediction {
  const { free } = measureEnergy(state)
  const outcome = free ? 'free' : 'bound'

  return {
    key: `energy-speed-${state.speed}`,
    correctValue: outcome,
    speak: ({ t, locale }) => ({
      prompt: t('energy.prompt', { speed: formatQuantity(state.speed, 3, locale) }),
      choices: [
        { value: 'bound', label: t('energy.choices.bound') },
        { value: 'free', label: t('energy.choices.free') },
      ],
      explanation: t(`energy.explanations.${outcome}`, {
        escape: formatQuantity(EARTH_ESCAPE_KMS, 3, locale),
      }),
    }),
  }
}

export const energyLab = {
  concept: 'energy',
  initial: { speed: 8 },
  reduce: (state, { params }) => ({ speed: clampTo(ENERGY_SPEED_RANGE, params.speed ?? state.speed) }),
  measure: measureEnergy,
  predict: predictEnergy,
} satisfies Lab<{ state: EnergyLabState; action: EnergyLabAction; measurement: EnergyLabMeasurement }>
