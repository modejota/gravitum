import type { Orbit } from '@gravitum/physics/orbits'
import type { OrbitTrace } from '@gravitum/physics/three-body'
import { createContext, use, useSyncExternalStore } from 'react'

import type { OrbitClock } from '#/features/three-body/orbit-clock.ts'

type OrbitPlayback = { orbit: Orbit; trace: OrbitTrace; clock: OrbitClock }

export const OrbitPlaybackContext = createContext<OrbitPlayback | null>(null)

export function useOrbitPlayback() {
  const playback = use(OrbitPlaybackContext)

  if (!playback) throw new Error('useOrbitPlayback needs an OrbitPlaybackProvider')

  const time = useSyncExternalStore(playback.clock.subscribe, playback.clock.snapshot, playback.clock.snapshot)

  return { ...playback, time }
}
