'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { useEffect, useRef } from 'react'

import type { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { OrbitPainter, type Framing } from '#/features/three-body/orbit-painter.ts'

const SECONDS_PER_LAP = 8

type OrbitCanvasProps = {
  orbit: Orbit
  clock: OrbitClock
  framing: Framing
  playing: boolean
  speed: number
  trails: boolean
}

export function OrbitCanvas({ orbit, clock, framing, playing, speed, trails }: OrbitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return undefined

    const painter = new OrbitPainter(canvas, orbit, framing)
    let visible = true
    let dirty = true
    let paintedTime = Number.NaN
    let previous = performance.now()
    let frame = 0

    const resizeObserver = new ResizeObserver(() => {
      painter.resize()
      dirty = true
    })

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
    })

    const tick = (now: number) => {
      const elapsed = Math.min(0.05, (now - previous) / 1000)

      previous = now

      if (playing) clock.advance((elapsed * speed * orbit.period) / SECONDS_PER_LAP)

      if (visible && (playing || dirty || clock.time !== paintedTime)) {
        painter.paint(clock.time, trails, playing ? now : 0)
        paintedTime = clock.time
        dirty = false
      }

      frame = requestAnimationFrame(tick)
    }

    resizeObserver.observe(canvas)
    visibilityObserver.observe(canvas)
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [orbit, clock, framing, playing, speed, trails])

  return <canvas ref={canvasRef} className="block size-full" />
}
