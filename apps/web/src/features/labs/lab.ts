export type LabTypes = {
  readonly state: object
  readonly action: { readonly type: string }
  readonly measurement: object
}

export type Lab<Types extends LabTypes> = {
  readonly initial: Types['state']
  readonly reduce: (state: Types['state'], action: Types['action']) => Types['state']
  readonly measure: (state: Types['state']) => Types['measurement']
}

export type Patch<State> = { readonly [Key in keyof State]?: State[Key] | undefined }

export type Range = { readonly min: number; readonly max: number; readonly step: number }

export function clampTo({ min, max }: Range, value: number) {
  return Math.min(max, Math.max(min, value))
}
