'use client'

import { orbitBySlug, type OrbitSlug } from '@gravitum/physics/orbits'
import { traceOrbit } from '@gravitum/physics/three-body'
import { useMemo, useState, type ReactNode } from 'react'

import { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { OrbitPlaybackContext } from '#/features/three-body/orbit-playback.ts'

export function OrbitPlaybackProvider({ slug, children }: { slug: OrbitSlug; children: ReactNode }) {
  const orbit = orbitBySlug(slug)
  const [clock] = useState(() => new OrbitClock(orbit.period))
  const playback = useMemo(() => ({ orbit, trace: traceOrbit(orbit.initial, orbit.period), clock }), [orbit, clock])

  return <OrbitPlaybackContext value={playback}>{children}</OrbitPlaybackContext>
}
