import type { Prediction, PredictionLog } from '#/features/labs/prediction.ts'
import { LABS, type LabAction, type LabId, type LabMeasurement, type LabState } from '#/features/labs/registry.ts'

type LabsSnapshot = { readonly [Id in LabId]: LabState<Id> }

export type LabsPredictionLog = PredictionLog<LabId>

export type LabsStore = {
  readonly read: <Id extends LabId>(id: Id) => LabState<Id>
  readonly dispatch: <Id extends LabId>(id: Id, action: LabAction<Id>) => void
  readonly measure: <Id extends LabId>(id: Id) => LabMeasurement<Id>
  readonly readPredictions: () => LabsPredictionLog
  readonly commitPrediction: (id: LabId, prediction: Prediction, value: string) => void
  readonly waivePrediction: (id: LabId, prediction: Prediction | undefined) => void
  readonly subscribe: (listener: () => void) => () => void
}

export function createLabsStore(): LabsStore {
  let snapshot: LabsSnapshot = {
    'mutual-pull': LABS['mutual-pull'].initial,
    'force-lab': LABS['force-lab'].initial,
    'cannon-lab': LABS['cannon-lab'].initial,
    'weight-elsewhere': LABS['weight-elsewhere'].initial,
  }

  let predictions: LabsPredictionLog = { resolutions: {}, asked: 0, right: 0 }

  const listeners = new Set<() => void>()

  function notify() {
    for (const listener of listeners) listener()
  }

  return {
    read: id => snapshot[id],
    dispatch: (id, action) => {
      snapshot = { ...snapshot, [id]: LABS[id].reduce(snapshot[id], action) }

      notify()
    },
    measure: id => LABS[id].measure(snapshot[id]),
    readPredictions: () => predictions,
    commitPrediction: (id, prediction, value) => {
      if (predictions.resolutions[id]?.key === prediction.key) return

      const correct = value === prediction.correctValue

      predictions = {
        resolutions: { ...predictions.resolutions, [id]: { key: prediction.key, correct } },
        asked: predictions.asked + 1,
        right: predictions.right + (correct ? 1 : 0),
      }

      notify()
    },
    waivePrediction: (id, prediction) => {
      if (!prediction || predictions.resolutions[id]?.key === prediction.key) return

      predictions = {
        ...predictions,
        resolutions: { ...predictions.resolutions, [id]: { key: prediction.key, correct: undefined } },
      }

      notify()
    },
    subscribe: listener => {
      listeners.add(listener)

      return () => listeners.delete(listener)
    },
  }
}
