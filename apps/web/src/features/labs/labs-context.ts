import type { LabId } from '@gravitum/contracts/tutor'
import { useLocale, useTranslations } from 'next-intl'
import { createContext, use, useCallback, useMemo, useSyncExternalStore } from 'react'

import { isRevealed, type PredictionVoice } from '#/features/labs/prediction.ts'
import { LABS, type LabAction } from '#/features/labs/registry.ts'
import type { LabsStore } from '#/features/labs/store.ts'
import { usePredictionsEnabled } from '#/features/shell/predictions-preference.ts'

export const LabsContext = createContext<LabsStore | null>(null)

function useLabsStore(caller: string) {
  const store = use(LabsContext)

  if (!store) throw new Error(`${caller} needs a LabsProvider`)

  return store
}

export function useLab<Id extends LabId>(id: Id) {
  const store = useLabsStore('useLab')

  const state = useSyncExternalStore(
    store.subscribe,
    () => store.read(id),
    () => store.read(id),
  )

  const measurement = useMemo(() => LABS[id].measure(state), [id, state])

  const dispatch = useCallback((action: LabAction<Id>) => store.dispatch(id, action), [store, id])

  return { state, measurement, dispatch }
}

export function usePredictionVoice(): PredictionVoice {
  const t = useTranslations('labs')
  const locale = useLocale()

  return { t, locale }
}

function usePredictionState(id: LabId, caller: string) {
  const store = useLabsStore(caller)
  const enabled = usePredictionsEnabled()
  const log = useSyncExternalStore(store.subscribe, store.readPredictions, store.readPredictions)

  const current = useSyncExternalStore(
    store.subscribe,
    () => store.readPrediction(id),
    () => store.readPrediction(id),
  )

  const prediction = enabled ? current : undefined
  const resolution = log.resolutions[id]

  return { store, prediction, resolution, revealed: isRevealed(prediction, resolution), log }
}

export function useLabRevealed(id: LabId) {
  return usePredictionState(id, 'useLabRevealed').revealed
}

export function useLabPrediction(id: LabId) {
  const voice = usePredictionVoice()
  const { store, prediction, resolution, revealed, log } = usePredictionState(id, 'useLabPrediction')
  const text = prediction?.speak(voice)

  const commit = (value: string) => {
    if (prediction) store.commitPrediction(id, prediction, value)
  }

  return { prediction, text, resolution, revealed, log, commit }
}
