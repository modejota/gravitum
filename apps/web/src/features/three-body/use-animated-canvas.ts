'use client'

import { useEffect, useRef } from 'react'

import type { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { useElementActive } from '#/lib/use-element-active.ts'

export type CanvasAnimation = {
  readonly resize: () => void
  readonly paint: (time: number) => void
  readonly stepPerSecond: number
}

export function useAnimatedCanvas(
  clock: OrbitClock,
  playing: boolean,
  create: (canvas: HTMLCanvasElement) => CanvasAnimation | undefined,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const active = useElementActive(canvasRef)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return undefined

    const animation = create(canvas)

    if (!animation) return undefined

    let paintedTime = Number.NaN
    let previous = performance.now()
    let frame = 0

    const paintNow = () => {
      animation.paint(clock.time)
      paintedTime = clock.time
    }

    const tick = (now: number) => {
      frame = 0

      if (!active) return

      const elapsed = Math.min(0.05, (now - previous) / 1000)

      previous = now

      if (playing) clock.advance(elapsed * animation.stepPerSecond)

      if (clock.time !== paintedTime) paintNow()

      if (playing) frame = requestAnimationFrame(tick)
    }

    const resizeObserver = new ResizeObserver(() => {
      animation.resize()

      if (active) paintNow()
    })

    const unsubscribeClock = clock.subscribe(() => {
      if (!playing && active && clock.time !== paintedTime) paintNow()
    })

    resizeObserver.observe(canvas)
    paintNow()

    if (active && playing) {
      previous = performance.now()
      frame = requestAnimationFrame(tick)
    }

    return () => {
      cancelAnimationFrame(frame)
      unsubscribeClock()
      resizeObserver.disconnect()
    }
  }, [active, clock, playing, create])

  return canvasRef
}
