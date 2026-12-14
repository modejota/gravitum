'use client'

import { orbitBySlug, type OrbitSlug } from '@gravitum/physics/orbits'
import { SAMPLES_PER_PERIOD, traceOrbit } from '@gravitum/physics/three-body'
import { Canvas, useFrame } from '@react-three/fiber'
import { useTranslations } from 'next-intl'
import { useMemo, useRef, useState } from 'react'
import type { Group, Mesh } from 'three'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import { PauseIcon, PlayIcon } from '#/lib/player-icons.tsx'
import { useElementActive } from '#/lib/use-element-active.ts'
import { usePrefersReducedMotion } from '#/lib/use-prefers-reduced-motion.ts'

type OrbitModelProps = { slug: OrbitSlug; label: string }

type Geometry = { setDrawRange: (start: number, count: number) => void }

type PositionArgs = [Float32Array, number]

const SECONDS_PER_LAP = 9

const TRAIL_SAMPLES = Math.floor(SAMPLES_PER_PERIOD * 0.22)

const RADIUS = 1

const BODY: [number, number, number] = [0.045, 24, 12]

const PATH_OPACITY = 0.3

const PIXEL_RATIO: [number, number] = [1, 2]

const CAMERA = { position: [0, -3.4, 2.3], fov: 32 } as const

const TILT: [number, number, number] = [0.15, 0, 0]

export function OrbitModel({ slug, label }: OrbitModelProps) {
  const t = useTranslations('threeBody.player')
  const reducedMotion = usePrefersReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const active = useElementActive(containerRef)
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null)
  const animated = choice === null ? !reducedMotion : choice === 'play'

  return (
    <div ref={containerRef} className="relative size-full">
      <span className="sr-only">{label}</span>
      <Canvas aria-hidden frameloop={animated && active ? 'always' : 'demand'} dpr={PIXEL_RATIO} camera={CAMERA}>
        <OrbitScene slug={slug} animated={animated && active} />
      </Canvas>
      <button
        type="button"
        onClick={() => setChoice(animated ? 'pause' : 'play')}
        className="absolute bottom-0 left-0 inline-flex min-h-10 items-center gap-2 border border-ink bg-plate px-3 text-base hover:bg-ink hover:text-paper"
      >
        {animated ? <PauseIcon /> : <PlayIcon />}
        {animated ? t('pause') : t('play')}
      </button>
    </div>
  )
}

function OrbitScene({ slug, animated }: { slug: OrbitSlug; animated: boolean }) {
  const bodies = useMemo(() => bodyTracks(slug), [slug])
  const groupRef = useRef<Group>(null)
  const bodyRefs = useRef<(Mesh | null)[]>([])
  const trailRefs = useRef<(Geometry | null)[]>([])
  const elapsed = useRef(0)

  useFrame((_, delta) => {
    if (animated) elapsed.current += Math.min(delta, 0.05)

    const sample = Math.floor(((elapsed.current / SECONDS_PER_LAP) % 1) * SAMPLES_PER_PERIOD)

    for (const [body, track] of bodies.entries()) {
      const [points] = track.lap

      bodyRefs.current[body]?.position.set(points[sample * 3] ?? 0, points[sample * 3 + 1] ?? 0, 0)
      trailRefs.current[body]?.setDrawRange(sample + SAMPLES_PER_PERIOD - TRAIL_SAMPLES, TRAIL_SAMPLES)
    }

    if (groupRef.current) groupRef.current.rotation.z = elapsed.current * 0.06
  })

  return (
    <group ref={groupRef} rotation={TILT}>
      {bodies.map(track => (
        <threeLine key={`path-${track.color}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={track.lap} />
          </bufferGeometry>
          <lineBasicMaterial color={track.color} transparent opacity={PATH_OPACITY} />
        </threeLine>
      ))}
      {bodies.map((track, body) => (
        <threeLine
          key={`trail-${track.color}`}
          ref={line => {
            trailRefs.current[body] = line?.geometry ?? null
          }}
        >
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={track.twoLaps} />
          </bufferGeometry>
          <lineBasicMaterial color={track.color} />
        </threeLine>
      ))}
      {bodies.map((track, body) => (
        <mesh
          key={`body-${track.color}`}
          ref={mesh => {
            bodyRefs.current[body] = mesh
          }}
        >
          <sphereGeometry args={BODY} />
          <meshBasicMaterial color={track.color} />
        </mesh>
      ))}
    </group>
  )
}

function bodyTracks(slug: OrbitSlug) {
  const orbit = orbitBySlug(slug)
  const { positions } = traceOrbit(orbit.initial, orbit.period)
  let reach = 0

  for (const coordinate of positions) {
    const magnitude = Math.abs(coordinate)

    if (magnitude > reach) reach = magnitude
  }

  const laps = (body: number, count: number): PositionArgs => {
    const points = new Float32Array(SAMPLES_PER_PERIOD * count * 3)

    for (let step = 0; step < SAMPLES_PER_PERIOD * count; step++) {
      const source = ((step % SAMPLES_PER_PERIOD) * 3 + body) * 2

      points[step * 3] = ((positions[source] ?? 0) / reach) * RADIUS
      points[step * 3 + 1] = ((positions[source + 1] ?? 0) / reach) * RADIUS
    }

    return [points, 3]
  }

  return ORBIT_INKS.map((color, body) => ({ color, lap: laps(body, 1), twoLaps: laps(body, 2) }))
}
