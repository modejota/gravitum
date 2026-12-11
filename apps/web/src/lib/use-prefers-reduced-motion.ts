import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY)

  query.addEventListener('change', onChange)

  return () => query.removeEventListener('change', onChange)
}
