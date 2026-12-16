import { useState, useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}

export function usePlaybackToggle() {
  const reducedMotion = usePrefersReducedMotion()
  const [choice, setChoice] = useState<boolean | null>(null)
  const playing = choice ?? !reducedMotion

  return [playing, () => setChoice(!playing)] as const
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY)

  query.addEventListener('change', onChange)

  return () => query.removeEventListener('change', onChange)
}
