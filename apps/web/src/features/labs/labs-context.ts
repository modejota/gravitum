import { useTranslations } from 'next-intl'
import { createContext, use, useCallback, useSyncExternalStore } from 'react'

import { isRevealed, type PredictionVoice } from '#/features/labs/prediction.ts'
import { PREDICTORS, type LabAction, type LabId } from '#/features/labs/registry.ts'
import type { LabsStore } from '#/features/labs/store.ts'
import { usePredictionsEnabled } from '#/features/shell/predictions-preference.ts'
import { useAppLocale } from '#/i18n/app-locale.ts'

export const LabsContext = createContext<LabsStore | null>(null)

export function useLab<Id extends LabId>(id: Id) {
  const store = use(LabsContext)

  if (!store) throw new Error('useLab needs a LabsProvider')

  const state = useSyncExternalStore(
    store.subscribe,
    () => store.read(id),
    () => store.read(id),
  )

  const dispatch = useCallback((action: LabAction<Id>) => store.dispatch(id, action), [store, id])

  return { state, dispatch }
}

export function usePredictionVoice(): PredictionVoice {
  const t = useTranslations('labs')
  const locale = useAppLocale()

  return { t, locale }
}

export function useLabPrediction<Id extends LabId>(id: Id) {
  const voice = usePredictionVoice()
  const store = use(LabsContext)

  if (!store) throw new Error('useLabPrediction needs a LabsProvider')

  const enabled = usePredictionsEnabled()
  const log = useSyncExternalStore(store.subscribe, store.readPredictions, store.readPredictions)

  const state = useSyncExternalStore(
    store.subscribe,
    () => store.read(id),
    () => store.read(id),
  )

  const prediction = enabled ? PREDICTORS[id](state) : undefined
  const text = prediction?.speak(voice)
  const resolution = log.resolutions[id]

  const commit = (value: string) => {
    if (prediction) store.commitPrediction(id, prediction, value)
  }

  return { prediction, text, resolution, revealed: isRevealed(prediction, resolution), log, commit }
}
