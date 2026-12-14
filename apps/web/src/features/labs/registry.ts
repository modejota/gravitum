import type { LabId, SetLabInput } from '@gravitum/contracts/tutor'

import {
  cannonLab,
  type CannonLabAction,
  type CannonLabMeasurement,
  type CannonLabState,
} from '#/features/labs/cannon-lab.ts'
import {
  energyLab,
  type EnergyLabAction,
  type EnergyLabMeasurement,
  type EnergyLabState,
} from '#/features/labs/energy-lab.ts'
import {
  forceLab,
  type ForceLabAction,
  type ForceLabMeasurement,
  type ForceLabState,
} from '#/features/labs/force-lab.ts'
import type { Lab } from '#/features/labs/lab.ts'
import {
  mutualPull,
  type MutualPullAction,
  type MutualPullMeasurement,
  type MutualPullState,
} from '#/features/labs/mutual-pull.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import {
  weightElsewhere,
  type WeightElsewhereAction,
  type WeightElsewhereMeasurement,
  type WeightElsewhereState,
} from '#/features/labs/weight-elsewhere.ts'

type LabCatalog = {
  'mutual-pull': { state: MutualPullState; action: MutualPullAction; measurement: MutualPullMeasurement }
  'force-lab': { state: ForceLabState; action: ForceLabAction; measurement: ForceLabMeasurement }
  'cannon-lab': { state: CannonLabState; action: CannonLabAction; measurement: CannonLabMeasurement }
  'weight-elsewhere': {
    state: WeightElsewhereState
    action: WeightElsewhereAction
    measurement: WeightElsewhereMeasurement
  }
  'energy-lab': { state: EnergyLabState; action: EnergyLabAction; measurement: EnergyLabMeasurement }
}

export type LabState<Id extends LabId> = LabCatalog[Id]['state']

export type LabAction<Id extends LabId> = LabCatalog[Id]['action']

export type LabMeasurement<Id extends LabId> = LabCatalog[Id]['measurement']

type LabRegistry = { readonly [Id in LabId]: Lab<LabCatalog[Id]> }

export const LABS: LabRegistry = {
  'mutual-pull': mutualPull,
  'force-lab': forceLab,
  'cannon-lab': cannonLab,
  'weight-elsewhere': weightElsewhere,
  'energy-lab': energyLab,
}

export function predictLabInput(input: SetLabInput): Prediction | undefined {
  if (input.labId === 'mutual-pull') {
    return mutualPull.predict(mutualPull.reduce(mutualPull.initial, { type: 'set', params: input.params }))
  }

  if (input.labId === 'force-lab') {
    return forceLab.predict(forceLab.reduce(forceLab.initial, { type: 'set', params: input.params }))
  }

  if (input.labId === 'cannon-lab') {
    return cannonLab.predict(cannonLab.reduce(cannonLab.initial, { type: 'set', params: input.params }))
  }

  if (input.labId === 'weight-elsewhere') return weightElsewhere.predict()

  return energyLab.predict(energyLab.reduce(energyLab.initial, { type: 'set', params: input.params }))
}
