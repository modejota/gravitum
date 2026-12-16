import type { ConceptId, LabId, LabState as ContractLabState, SetLabInput } from '@gravitum/contracts/tutor'

import type { Prediction } from '#/features/labs/prediction.ts'

export type ContractLabStateFor<Id extends LabId> = Readonly<Omit<Extract<ContractLabState, { labId: Id }>, 'labId'>>

export type SetLabAction<Id extends LabId> = {
  readonly type: 'set'
  readonly params: Extract<SetLabInput, { labId: Id }>['params']
}

type LabTypes = {
  readonly state: object
  readonly action: { readonly type: string }
  readonly measurement: object
}

export type Lab<Types extends LabTypes> = {
  readonly concept: ConceptId
  readonly initial: Types['state']
  readonly reduce: (state: Types['state'], action: Types['action']) => Types['state']
  readonly measure: (state: Types['state']) => Types['measurement']
  readonly predict: (state: Types['state']) => Prediction | undefined
  readonly experiment?: Types['action']
}

export type Range = { readonly min: number; readonly max: number; readonly step: number }

export function clampTo({ min, max }: Range, value: number) {
  return Math.min(max, Math.max(min, value))
}
