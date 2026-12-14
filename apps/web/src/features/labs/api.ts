import { PREDICTORS, type LabAction, type LabId, type LabMeasurement, type LabState } from '#/features/labs/registry.ts'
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
  store.waivePrediction(labId, PREDICTORS[labId](store.read(labId)))
}

export function readLabState<Id extends LabId>(labId: Id): LabState<Id> {
  return requireStore().read(labId)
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
