import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'gravitum.predictions'

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function enabled() {
  return window.localStorage.getItem(STORAGE_KEY) !== 'off'
}

export function setPredictionsEnabled(next: boolean) {
  window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off')

  for (const listener of listeners) listener()
}

export function usePredictionsEnabled() {
  return useSyncExternalStore(subscribe, enabled, () => true)
}
