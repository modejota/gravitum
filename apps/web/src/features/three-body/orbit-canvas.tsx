'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { useCallback } from 'react'

import type { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { OrbitPainter } from '#/features/three-body/orbit-painter.ts'
import { useAnimatedCanvas } from '#/features/three-body/use-animated-canvas.ts'

const SECONDS_PER_LAP = 8

type OrbitCanvasProps = {
  orbit: Orbit
  positions: Float32Array
  clock: OrbitClock
  playing: boolean
  speed: number
  trails: boolean
}

export function OrbitCanvas({ orbit, positions, clock, playing, speed, trails }: OrbitCanvasProps) {
  const create = useCallback(
    (canvas: HTMLCanvasElement) => {
      const painter = new OrbitPainter(canvas, positions, orbit.period)

      return {
        resize: () => painter.resize(),
        paint: (time: number) => painter.paint(time, trails),
        stepPerSecond: (speed * orbit.period) / SECONDS_PER_LAP,
      }
    },
    [orbit.period, positions, speed, trails],
  )

  const canvasRef = useAnimatedCanvas(clock, playing, create)

  return <canvas ref={canvasRef} className="block size-full" />
}
