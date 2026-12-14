import type { LabId, LabState as ContractLabState, SetLabInput } from '@gravitum/contracts/tutor'

import { LABS, type LabAction, type LabMeasurement, type LabState } from '#/features/labs/registry.ts'
import type { LabsStore } from '#/features/labs/store.ts'

let activeStore: LabsStore | undefined

const arrivals = new Set<() => void>()

export function activateLabsStore(store: LabsStore) {
  activeStore = store

  for (const arrive of arrivals) arrive()

  return () => {
    if (activeStore === store) activeStore = undefined
  }
}

export function dispatchLabAction<Id extends LabId>(labId: Id, action: LabAction<Id>) {
  const store = requireStore()

  store.dispatch(labId, action)
  store.waivePrediction(labId, LABS[labId].predict(store.read(labId)))
}

export function applyLabParams(input: SetLabInput) {
  switch (input.labId) {
    case 'mutual-pull':
      dispatchLabAction('mutual-pull', { type: 'set', params: input.params })

      return
    case 'force-lab':
      dispatchLabAction('force-lab', { type: 'set', params: input.params })

      return
    case 'cannon-lab':
      dispatchLabAction('cannon-lab', { type: 'set', params: input.params })

      return
    case 'weight-elsewhere':
      dispatchLabAction('weight-elsewhere', { type: 'set', params: input.params })

      return
    case 'energy-lab':
      dispatchLabAction('energy-lab', { type: 'set', params: input.params })
  }
}

export function runLabExperiment<Id extends LabId>(labId: Id): LabMeasurement<Id> {
  const experiment = LABS[labId].experiment

  if (experiment) dispatchLabAction(labId, experiment)

  return measureLab(labId)
}

export function readLabState<Id extends LabId>(labId: Id): LabState<Id> {
  return requireStore().read(labId)
}

export function readAllLabStates(): ContractLabState[] {
  if (!isLabsPageActive()) return []

  return [
    { labId: 'mutual-pull', ...readLabState('mutual-pull') },
    { labId: 'force-lab', ...readLabState('force-lab') },
    { labId: 'cannon-lab', ...readLabState('cannon-lab') },
    { labId: 'weight-elsewhere', ...readLabState('weight-elsewhere') },
    { labId: 'energy-lab', ...readLabState('energy-lab') },
  ]
}

export function measureLab<Id extends LabId>(labId: Id): LabMeasurement<Id> {
  return requireStore().measure(labId)
}

function requireStore() {
  if (!activeStore) throw new Error('The labs API needs a mounted LabsProvider')

  return activeStore
}

export function isLabsPageActive() {
  return activeStore !== undefined
}

export function labsPageReady(timeoutMs: number) {
  if (isLabsPageActive()) return Promise.resolve(true)

  return new Promise<boolean>(resolve => {
    const settle = (ready: boolean) => {
      arrivals.delete(arrive)
      clearTimeout(timer)
      resolve(ready)
    }

    const arrive = () => settle(true)

    const timer = setTimeout(() => settle(false), timeoutMs)

    arrivals.add(arrive)
  })
}
