'use client'

import { ASTRONOMICAL_UNIT, EARTH, orbitalPeriodDays, PLANETS, SUN } from '@gravitum/physics/gravitation'
import { Canvas, useFrame } from '@react-three/fiber'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import type { Mesh } from 'three'

import { PLANET_COLORS } from '#/features/gravity/planet-colors.ts'
import { PauseIcon, PlayIcon } from '#/lib/player-icons.tsx'
import { useElementActive } from '#/lib/use-element-active.ts'
import { usePrefersReducedMotion } from '#/lib/use-prefers-reduced-motion.ts'

type Triple = [number, number, number]

const INK = PLANET_COLORS.sun

const DAYS_PER_SECOND = 40

const ORBIT_SEGMENTS = 160

const ORBITS = PLANETS.map((planet, index) => {
  const radius = 0.9 + Math.sqrt(planet.semiMajorAxis / ASTRONOMICAL_UNIT) * 1.35

  return {
    id: planet.id,
    radius,
    periodDays: orbitalPeriodDays(planet.semiMajorAxis, SUN.mass),
    phase: index * 1.7,
    color: PLANET_COLORS[planet.id],
    ring: ringOf(radius),
    size: sphereOf(0.06 + Math.cbrt(planet.radius / EARTH.radius) * 0.05),
  }
})

function ringOf(radius: number): [Float32Array, number] {
  const points = Array.from({ length: ORBIT_SEGMENTS }, (_, step) => {
    const angle = (step / ORBIT_SEGMENTS) * Math.PI * 2

    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius]
  })

  return [new Float32Array(points.flat()), 3]
}

function sphereOf(radius: number): Triple {
  return [radius, 20, 12]
}

const PIXEL_RATIO: [number, number] = [1, 2]

const CAMERA = { position: [0, 7.8, 9.6], fov: 40 } as const

const SUN_SIZE: Triple = [0.32, 32, 16]

export function SolarSystemModel() {
  const t = useTranslations('gravity.solar')
  const reducedMotion = usePrefersReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const active = useElementActive(stageRef)
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null)
  const running = choice === null ? !reducedMotion : choice === 'play'

  return (
    <div className="flex flex-col gap-3">
      <div ref={stageRef} className="aspect-[5/4] w-full">
        <span className="sr-only">{t('label')}</span>
        <Canvas
          aria-hidden
          frameloop={running && active ? 'always' : 'demand'}
          dpr={PIXEL_RATIO}
          camera={CAMERA}
          onCreated={({ camera }) => camera.lookAt(0, -0.4, 0)}
        >
          <SolarSystem running={running && active} />
        </Canvas>
      </div>
      <button
        type="button"
        onClick={() => setChoice(running ? 'pause' : 'play')}
        className="inline-flex min-h-11 items-center gap-2.5 self-start border border-ink px-5 text-lg hover:bg-ink hover:text-paper"
      >
        {running ? <PauseIcon /> : <PlayIcon />}
        {running ? t('pause') : t('play')}
      </button>
    </div>
  )
}

function SolarSystem({ running }: { running: boolean }) {
  const planetRefs = useRef<(Mesh | null)[]>([])
  const days = useRef(0)

  useFrame((_, delta) => {
    if (running) days.current += Math.min(delta, 0.05) * DAYS_PER_SECOND

    for (const [index, orbit] of ORBITS.entries()) {
      const angle = orbit.phase + (days.current / orbit.periodDays) * Math.PI * 2

      planetRefs.current[index]?.position.set(Math.cos(angle) * orbit.radius, 0, -Math.sin(angle) * orbit.radius)
    }
  })

  return (
    <group>
      <mesh>
        <sphereGeometry args={SUN_SIZE} />
        <meshBasicMaterial color={INK} wireframe />
      </mesh>
      {ORBITS.map((orbit, index) => (
        <group key={orbit.id}>
          <lineLoop>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={orbit.ring} />
            </bufferGeometry>
            <lineBasicMaterial color={orbit.color} transparent opacity={0.75} />
          </lineLoop>
          <mesh
            ref={mesh => {
              planetRefs.current[index] = mesh
            }}
          >
            <sphereGeometry args={orbit.size} />
            <meshBasicMaterial color={orbit.color} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
