import type { LabId } from '@gravitum/contracts/tutor'
import { useTranslations } from 'next-intl'
import { createContext, use, useCallback, useMemo, useSyncExternalStore } from 'react'

import { isRevealed, type PredictionVoice } from '#/features/labs/prediction.ts'
import { LABS, type LabAction } from '#/features/labs/registry.ts'
import type { LabsStore } from '#/features/labs/store.ts'
import { usePredictionsEnabled } from '#/features/shell/predictions-preference.ts'
import { useAppLocale } from '#/i18n/app-locale.ts'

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
  const locale = useAppLocale()

  return { t, locale }
}

export function useLabRevealed(id: LabId) {
  const store = useLabsStore('useLabRevealed')
  const enabled = usePredictionsEnabled()
  const log = useSyncExternalStore(store.subscribe, store.readPredictions, store.readPredictions)

  const current = useSyncExternalStore(
    store.subscribe,
    () => store.readPrediction(id),
    () => store.readPrediction(id),
  )

  return isRevealed(enabled ? current : undefined, log.resolutions[id])
}

export function useLabPrediction(id: LabId) {
  const voice = usePredictionVoice()
  const store = useLabsStore('useLabPrediction')
  const enabled = usePredictionsEnabled()
  const log = useSyncExternalStore(store.subscribe, store.readPredictions, store.readPredictions)

  const current = useSyncExternalStore(
    store.subscribe,
    () => store.readPrediction(id),
    () => store.readPrediction(id),
  )

  const prediction = enabled ? current : undefined
  const text = prediction?.speak(voice)
  const resolution = log.resolutions[id]

  const commit = (value: string) => {
    if (prediction) store.commitPrediction(id, prediction, value)
  }

  return { prediction, text, resolution, revealed: isRevealed(prediction, resolution), log, commit }
}
