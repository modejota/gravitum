import type { ConceptId } from '@gravitum/contracts/tutor'

import type { Prediction } from '#/features/labs/prediction.ts'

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

export type Patch<State> = { readonly [Key in keyof State]?: State[Key] | undefined }

export type Range = { readonly min: number; readonly max: number; readonly step: number }

export function clampTo({ min, max }: Range, value: number) {
  return Math.min(max, Math.max(min, value))
}
