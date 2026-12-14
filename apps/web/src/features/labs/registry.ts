import {
  cannonLab,
  predictCannon,
  type CannonLabAction,
  type CannonLabMeasurement,
  type CannonLabState,
} from '#/features/labs/cannon-lab.ts'
import {
  forceLab,
  predictForce,
  type ForceLabAction,
  type ForceLabMeasurement,
  type ForceLabState,
} from '#/features/labs/force-lab.ts'
import type { Lab } from '#/features/labs/lab.ts'
import {
  mutualPull,
  predictMutualPull,
  type MutualPullAction,
  type MutualPullMeasurement,
  type MutualPullState,
} from '#/features/labs/mutual-pull.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import {
  predictWeightOnMars,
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
}

export type LabId = keyof LabCatalog

export type LabState<Id extends LabId> = LabCatalog[Id]['state']

export type LabAction<Id extends LabId> = LabCatalog[Id]['action']

export type LabMeasurement<Id extends LabId> = LabCatalog[Id]['measurement']

type LabRegistry = { readonly [Id in LabId]: Lab<LabCatalog[Id]> }

export const LABS: LabRegistry = {
  'mutual-pull': mutualPull,
  'force-lab': forceLab,
  'cannon-lab': cannonLab,
  'weight-elsewhere': weightElsewhere,
}

type PredictorRegistry = { readonly [Id in LabId]: (state: LabState<Id>) => Prediction | undefined }

export const PREDICTORS: PredictorRegistry = {
  'mutual-pull': predictMutualPull,
  'force-lab': predictForce,
  'cannon-lab': predictCannon,
  'weight-elsewhere': predictWeightOnMars,
}
