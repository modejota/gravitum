'use client'

import { useEffect, useRef } from 'react'

import { paintPaths } from '#/features/three-body/path-painter.ts'

type PathsPlateProps = { positions: Float32Array | undefined; label: string; plate: string; caption: string }

export function PathsPlate({ positions, label, plate, caption }: PathsPlateProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas || !positions) return undefined

    paintPaths(canvas, positions)

    const observer = new ResizeObserver(() => paintPaths(canvas, positions))

    observer.observe(canvas)

    return () => observer.disconnect()
  }, [positions])

  return (
    <figure className="flex flex-col gap-3">
      <div className="plate-mark aspect-square w-full p-2 sm:p-4">
        <canvas ref={canvasRef} className="size-full" aria-label={label} />
      </div>
      <figcaption className="text-lg leading-snug">
        <span className="font-heading text-rubric">{plate}.</span> <span className="italic">{caption}</span>
      </figcaption>
    </figure>
  )
}
