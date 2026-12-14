import type { LabId } from '@gravitum/contracts/tutor'

import type { Prediction, PredictionLog } from '#/features/labs/prediction.ts'
import { LABS, type LabAction, type LabMeasurement, type LabState } from '#/features/labs/registry.ts'

type LabsSnapshot = { readonly [Id in LabId]: LabState<Id> }

type LabPredictions = { readonly [Id in LabId]: Prediction | undefined }

export type LabsStore = {
  readonly read: <Id extends LabId>(id: Id) => LabState<Id>
  readonly dispatch: <Id extends LabId>(id: Id, action: LabAction<Id>) => void
  readonly measure: <Id extends LabId>(id: Id) => LabMeasurement<Id>
  readonly readPrediction: (id: LabId) => Prediction | undefined
  readonly readPredictions: () => PredictionLog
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
    'energy-lab': LABS['energy-lab'].initial,
  }

  let currentPredictions: LabPredictions = {
    'mutual-pull': LABS['mutual-pull'].predict(snapshot['mutual-pull']),
    'force-lab': LABS['force-lab'].predict(snapshot['force-lab']),
    'cannon-lab': LABS['cannon-lab'].predict(snapshot['cannon-lab']),
    'weight-elsewhere': LABS['weight-elsewhere'].predict(snapshot['weight-elsewhere']),
    'energy-lab': LABS['energy-lab'].predict(snapshot['energy-lab']),
  }

  let predictions: PredictionLog = { resolutions: {}, asked: 0, right: 0 }

  const listeners = new Set<() => void>()

  function notify() {
    for (const listener of listeners) listener()
  }

  return {
    read: id => snapshot[id],
    dispatch: (id, action) => {
      const next = LABS[id].reduce(snapshot[id], action)

      snapshot = { ...snapshot, [id]: next }
      currentPredictions = { ...currentPredictions, [id]: LABS[id].predict(next) }

      notify()
    },
    measure: id => LABS[id].measure(snapshot[id]),
    readPrediction: id => currentPredictions[id],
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
