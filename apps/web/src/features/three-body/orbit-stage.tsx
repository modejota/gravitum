'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { useFormatter, useTranslations } from 'next-intl'
import { useCallback, useMemo, useState } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { RangeControl } from '#/features/book/range-control.tsx'
import type { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { OrbitPainter } from '#/features/three-body/orbit-painter.ts'
import { useOrbitPlayback } from '#/features/three-body/orbit-playback.ts'
import { useAnimatedCanvas } from '#/features/three-body/use-animated-canvas.ts'
import { PauseIcon, PlayIcon, RestartIcon, TrailIcon } from '#/lib/player-icons.tsx'
import { usePlaybackToggle } from '#/lib/use-prefers-reduced-motion.ts'

const SECONDS_PER_LAP = 8

const SPEEDS = ['0.25', '0.5', '1', '2', '4'] as const

type Speed = (typeof SPEEDS)[number]

const TIME_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const

export function OrbitStage() {
  const t = useTranslations('threeBody')
  const orbitText = useTranslations('orbits')
  const format = useFormatter()
  const { orbit, trace, clock, time } = useOrbitPlayback()
  const slug = orbit.slug
  const [playing, togglePlaying] = usePlaybackToggle()
  const [speed, setSpeed] = useState<Speed>('1')
  const [trails, setTrails] = useState(true)

  const speedChoices = useMemo(
    () => SPEEDS.map(value => ({ value, label: `${format.number(Number(value))}×` })),
    [format],
  )

  return (
    <>
      <figure className="flex flex-col gap-3">
        <div className="plate-mark aspect-square w-full p-2 sm:p-4">
          <span className="sr-only">
            {t('player.simulation', { name: orbitText(`${slug}.name`), summary: orbitText(`${slug}.summary`) })}
          </span>
          <div aria-hidden className="size-full">
            <OrbitCanvas
              orbit={orbit}
              positions={trace.positions}
              clock={clock}
              playing={playing}
              speed={Number(speed)}
              trails={trails}
            />
          </div>
        </div>
        <figcaption className="text-lg leading-snug">
          <span className="font-heading text-rubric">{t('plates.one')}.</span>{' '}
          <span className="italic">{t('player.plateCaption')}</span>
        </figcaption>
      </figure>

      <div className="flex flex-col gap-6 border-t border-border pt-6">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={togglePlaying}
            className="inline-flex min-h-11 min-w-36 items-center justify-center gap-2.5 bg-ink px-5 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric"
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            {playing ? t('player.pause') : t('player.play')}
          </button>
          <button
            type="button"
            onClick={() => clock.seek(0)}
            className="inline-flex min-h-11 items-center gap-2.5 border border-ink px-5 text-lg hover:bg-ink hover:text-paper"
          >
            <RestartIcon />
            {t('player.restart')}
          </button>
          <button
            type="button"
            aria-pressed={trails}
            onClick={() => setTrails(!trails)}
            className="inline-flex min-h-11 items-center gap-2.5 border border-ink px-5 text-lg hover:bg-ink hover:text-paper aria-pressed:bg-ink aria-pressed:text-paper"
          >
            <TrailIcon />
            {t('player.trails')}
          </button>
        </div>
        <RangeControl
          label={t('player.timeLabel')}
          valueText={t('player.timeValue', {
            time: format.number(time, TIME_FORMAT),
            period: format.number(orbit.period, TIME_FORMAT),
          })}
          min={0}
          max={orbit.period}
          step={orbit.period / 500}
          value={time}
          onChange={value => clock.seek(value)}
        />
        <ChoiceGroup
          legend={t('player.speedLegend')}
          name="orbit-speed"
          choices={speedChoices}
          value={speed}
          onChange={setSpeed}
        />
      </div>
    </>
  )
}

type OrbitCanvasProps = {
  orbit: Orbit
  positions: Float32Array
  clock: OrbitClock
  playing: boolean
  speed: number
  trails: boolean
}

function OrbitCanvas({ orbit, positions, clock, playing, speed, trails }: OrbitCanvasProps) {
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
