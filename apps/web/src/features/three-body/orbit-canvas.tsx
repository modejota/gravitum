'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { useEffect, useRef } from 'react'

import type { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { OrbitPainter } from '#/features/three-body/orbit-painter.ts'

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
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return undefined

    const painter = new OrbitPainter(canvas, positions, orbit.period)
    let visible = true
    let pageVisible = !document.hidden
    let paintedTime = Number.NaN
    let previous = performance.now()
    let frame = 0

    const paintNow = () => {
      painter.paint(clock.time, trails)
      paintedTime = clock.time
    }

    const stop = () => {
      if (frame === 0) return

      cancelAnimationFrame(frame)
      frame = 0
    }

    const tick = (now: number) => {
      frame = 0

      if (!visible || !pageVisible) return

      const elapsed = Math.min(0.05, (now - previous) / 1000)

      previous = now

      if (playing) clock.advance((elapsed * speed * orbit.period) / SECONDS_PER_LAP)

      if (clock.time !== paintedTime) paintNow()

      if (playing) frame = requestAnimationFrame(tick)
    }

    const schedule = () => {
      if (!visible || !pageVisible) {
        stop()

        return
      }

      if (playing) {
        if (frame === 0) {
          previous = performance.now()
          frame = requestAnimationFrame(tick)
        }
      } else {
        stop()
        paintNow()
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      painter.resize()

      if (visible && pageVisible) paintNow()
    })

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      schedule()
    })

    const onVisibilityChange = () => {
      pageVisible = !document.hidden
      schedule()
    }

    const unsubscribeClock = clock.subscribe(() => {
      if (!playing && visible && pageVisible && clock.time !== paintedTime) paintNow()
    })

    resizeObserver.observe(canvas)
    visibilityObserver.observe(canvas)
    document.addEventListener('visibilitychange', onVisibilityChange)
    paintNow()
    schedule()

    return () => {
      cancelAnimationFrame(frame)
      unsubscribeClock()
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [orbit.period, positions, clock, playing, speed, trails])

  return <canvas ref={canvasRef} className="block size-full" />
}
