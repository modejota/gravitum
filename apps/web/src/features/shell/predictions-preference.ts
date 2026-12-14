import { useSyncExternalStore } from 'react'

import { browserStorage, readStorage, writeStorage } from '#/lib/safe-storage.ts'

const STORAGE_KEY = 'gravitum.predictions'

const listeners = new Set<() => void>()

let fallbackEnabled = true

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function enabled() {
  const stored = readStorage(browserStorage('local'), STORAGE_KEY)

  if (stored === null) return fallbackEnabled

  return stored !== 'off'
}

export function setPredictionsEnabled(next: boolean) {
  fallbackEnabled = next
  writeStorage(browserStorage('local'), STORAGE_KEY, next ? 'on' : 'off')

  for (const listener of listeners) listener()
}

export function usePredictionsEnabled() {
  return useSyncExternalStore(subscribe, enabled, () => true)
}
