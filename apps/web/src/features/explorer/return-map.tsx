'use client'

import { RETURN_MAP, SEARCH_HORIZON, type LaunchVelocity } from '@gravitum/physics/explorer'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'

import { paintReturnMap, velocityAt } from '#/features/explorer/return-map-painter.ts'
import { ReturnMapScan } from '#/features/explorer/return-map-scan.ts'

type ReturnMapProps = { at: LaunchVelocity; onPick: (velocity: LaunchVelocity) => void }

export function ReturnMap({ at, onPick }: ReturnMapProps) {
  const t = useTranslations('explorer.map')
  const [scan] = useState(() => new ReturnMapScan())
  const { distances, scanned, failed } = useSyncExternalStore(scan.subscribe, scan.snapshot, scan.snapshot)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pickAt = useEffectEvent(onPick)

  useEffect(() => {
    scan.start()

    return () => scan.dispose()
  }, [scan])

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return undefined

    const paint = () => paintReturnMap(canvas, distances, at)
    const pick = (event: MouseEvent) => pickAt(velocityAt(canvas, event.clientX, event.clientY))
    const observer = new ResizeObserver(paint)

    paint()
    observer.observe(canvas)
    canvas.addEventListener('click', pick)

    return () => {
      observer.disconnect()
      canvas.removeEventListener('click', pick)
    }
  }, [distances, at])

  return (
    <figure className="flex flex-col gap-3">
      <div className="plate-mark aspect-square w-full p-2 sm:p-4">
        <span className="sr-only">{t('label')}</span>
        <canvas ref={canvasRef} aria-hidden className="size-full cursor-crosshair" />
      </div>
      <figcaption className="text-lg leading-snug">
        <span className="font-heading text-rubric">{t('plate')}.</span>{' '}
        <span className="italic">{t('caption', { horizon: String(SEARCH_HORIZON) })}</span>
      </figcaption>
      {!failed && scanned < RETURN_MAP.cells && (
        <output className="text-base text-muted-foreground italic">
          {t('scanning', { scanned, total: RETURN_MAP.cells })}
        </output>
      )}
    </figure>
  )
}
