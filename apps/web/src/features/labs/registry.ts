import type { LabId, SetLabInput } from '@gravitum/contracts/tutor'

import { cannonLab } from '#/features/labs/cannon-lab.ts'
import { energyLab } from '#/features/labs/energy-lab.ts'
import { forceLab } from '#/features/labs/force-lab.ts'
import type { ContractLabStateFor, Lab } from '#/features/labs/lab.ts'
import { mutualPull } from '#/features/labs/mutual-pull.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import { weightElsewhere } from '#/features/labs/weight-elsewhere.ts'

const RAW_LABS = {
  'mutual-pull': mutualPull,
  'force-lab': forceLab,
  'cannon-lab': cannonLab,
  'weight-elsewhere': weightElsewhere,
  'energy-lab': energyLab,
} as const

export type LabState<Id extends LabId> = ContractLabStateFor<Id>

export type LabAction<Id extends LabId> = Parameters<(typeof RAW_LABS)[Id]['reduce']>[1]

export type LabMeasurement<Id extends LabId> = ReturnType<(typeof RAW_LABS)[Id]['measure']>

type LabRegistry = {
  readonly [Id in LabId]: Lab<{ state: LabState<Id>; action: LabAction<Id>; measurement: LabMeasurement<Id> }>
}

export const LABS: LabRegistry = RAW_LABS

export function predictLabInput(input: SetLabInput): Prediction | undefined {
  switch (input.labId) {
    case 'mutual-pull':
      return mutualPull.predict(mutualPull.reduce(mutualPull.initial, { type: 'set', params: input.params }))
    case 'force-lab':
      return forceLab.predict(forceLab.reduce(forceLab.initial, { type: 'set', params: input.params }))
    case 'cannon-lab':
      return cannonLab.predict(cannonLab.reduce(cannonLab.initial, { type: 'set', params: input.params }))
    case 'weight-elsewhere':
      return weightElsewhere.predict()
    case 'energy-lab':
      return energyLab.predict(energyLab.reduce(energyLab.initial, { type: 'set', params: input.params }))
    default:
      return input satisfies never
  }
}
