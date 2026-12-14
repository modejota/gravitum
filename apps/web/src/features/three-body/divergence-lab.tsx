'use client'

import { type Divergence, type Orbit } from '@gravitum/physics/orbits'
import { SAMPLES_PER_PERIOD } from '@gravitum/physics/three-body'
import { useFormatter, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { z } from 'zod'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { OrbitClock } from '#/features/three-body/orbit-clock.ts'
import { TwinPainter } from '#/features/three-body/twin-painter.ts'
import { useDivergence } from '#/features/three-body/use-divergence.ts'
import type { Translator } from '#/i18n/translator.ts'
import { PauseIcon, PlayIcon, RestartIcon } from '#/lib/player-icons.tsx'
import { usePrefersReducedMotion } from '#/lib/use-prefers-reduced-motion.ts'

const PERIODS = 10

const LOST = 0.1

const SECONDS_PER_LAP = 2.5

const NUDGES = [
  { value: '1e-9', name: 'billionth' },
  { value: '1e-6', name: 'millionth' },
  { value: '1e-3', name: 'thousandth' },
] as const

type Nudge = (typeof NUDGES)[number]['value']

const NudgeSchema = z.literal(NUDGES.map(({ value }) => value))

const DEFAULT_NUDGE: Nudge = '1e-6'

const PLOT = { left: 72, right: 584, top: 20, bottom: 236 }

const DECADES = [-8, -6, -4, -2, 0] as const

const LOWEST = -10

const HIGHEST = 1

const STRIDE = 20

const PERIOD_MARKS = Array.from({ length: PERIODS / 2 + 1 }, (_, index) => index * 2)

const MAGNITUDE = { maximumSignificantDigits: 2 } as const

export function DivergenceLab({ orbit }: { orbit: Orbit }) {
  const t = useTranslations('threeBody')
  const orbitText = useTranslations('orbits')
  const format = useFormatter()
  const params = useSearchParams()

  const [nudge, setNudge] = useState<Nudge>(() => {
    const shared = NudgeSchema.safeParse(params.get('nudge'))

    return shared.success ? shared.data : DEFAULT_NUDGE
  })

  const { divergence, settled } = useDivergence(orbit.slug, Number(nudge), PERIODS)
  const [clock] = useState(() => new OrbitClock(orbit.period * PERIODS))
  const time = useSyncExternalStore(clock.subscribe, clock.snapshot, clock.snapshot)
  const reducedMotion = usePrefersReducedMotion()
  const [playChoice, setPlayChoice] = useState<boolean | null>(null)
  const playing = playChoice ?? !reducedMotion

  const sample = Math.min(
    divergence ? divergence.separation.length - 1 : 0,
    Math.floor((time / orbit.period) * SAMPLES_PER_PERIOD),
  )

  const nudgeChoices = useMemo(
    () => NUDGES.map(({ value, name }) => ({ value, label: t(`divergence.nudges.${name}`) })),
    [t],
  )

  const choose = (next: Nudge) => {
    const url = new URL(window.location.href)

    url.searchParams.set('nudge', next)
    window.history.replaceState(null, '', url)
    setNudge(next)
  }

  const nudgeSize = nudgeChoices.find(choice => choice.value === nudge)?.label.toLowerCase() ?? nudge

  const summary = divergence
    ? verdictText(divergence, t, format.number(finalFactor(divergence), MAGNITUDE))
    : t('divergence.calculating')

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 text-xl leading-relaxed">
        <p className="max-w-[72ch]">{t('divergence.intro', { size: nudgeSize, periods: PERIODS })}</p>
        <div className="flex flex-wrap items-end gap-x-12 gap-y-6">
          <ChoiceGroup
            legend={t('divergence.nudgeLegend')}
            name="nudge"
            choices={nudgeChoices}
            value={nudge}
            onChange={choose}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPlayChoice(!playing)}
              className="inline-flex min-h-11 min-w-64 items-center justify-center gap-2.5 bg-ink px-5 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric"
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
              {playing ? t('divergence.pause') : t('divergence.play')}
            </button>
            <button
              type="button"
              onClick={() => clock.seek(0)}
              className="inline-flex min-h-11 items-center gap-2.5 border border-ink px-5 text-lg hover:bg-ink hover:text-paper"
            >
              <RestartIcon />
              {t('divergence.restart')}
            </button>
            <span className="font-heading text-xl italic tabular-nums">
              {t('divergence.lap', { lap: Math.min(PERIODS, Math.floor(time / orbit.period) + 1), total: PERIODS })}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="plate-mark relative aspect-[4/3] w-full lg:aspect-auto lg:min-h-80">
          <span className="sr-only">{t('divergence.animation', { periods: PERIODS, summary })}</span>
          <div aria-hidden className="absolute inset-2 sm:inset-4">
            {divergence && <TwinCanvas divergence={divergence} clock={clock} playing={playing} period={orbit.period} />}
          </div>
        </div>

        {divergence && (
          <DivergenceChart
            divergence={divergence}
            sample={sample}
            name={orbitText(`${orbit.slug}.name`)}
            summary={summary}
          />
        )}
      </div>

      <p data-testid="divergence-verdict" aria-busy={!settled} className="max-w-[72ch] text-xl leading-relaxed">
        {summary}
      </p>
    </div>
  )
}

type TwinCanvasProps = {
  divergence: Divergence
  clock: OrbitClock
  playing: boolean
  period: number
}

function TwinCanvas({ divergence, clock, playing, period }: TwinCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return undefined

    const painter = new TwinPainter(canvas, divergence.reference, divergence.nudged)
    const lastSample = divergence.separation.length - 1
    let visible = true
    let pageVisible = !document.hidden
    let paintedSample = -1
    let previous = performance.now()
    let frame = 0

    const currentSample = () => Math.min(lastSample, Math.floor((clock.time / period) * SAMPLES_PER_PERIOD))

    const paintNow = () => {
      const sample = currentSample()

      painter.paint(sample)
      paintedSample = sample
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

      if (playing) clock.advance((elapsed * period) / SECONDS_PER_LAP)

      if (currentSample() !== paintedSample) paintNow()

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
      if (!playing && visible && pageVisible && currentSample() !== paintedSample) paintNow()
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
  }, [divergence, clock, playing, period])

  return <canvas ref={canvasRef} className="block size-full" />
}

type DivergenceChartProps = {
  divergence: Divergence
  sample: number
  name: string
  summary: string
}

function DivergenceChart({ divergence, sample, name, summary }: DivergenceChartProps) {
  const t = useTranslations('threeBody')
  const curve = useMemo(() => curveOf(divergence), [divergence])
  const cursor = plotX(sample)

  return (
    <figure className="flex flex-col gap-3">
      <div className="plate-mark flex flex-1 items-center px-3 py-5 sm:px-5">
        <svg
          role="img"
          aria-label={t('divergence.chartLabel', { periods: PERIODS, summary })}
          viewBox="0 0 600 290"
          className="w-full"
          fill="none"
        >
          <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.bottom}H${PLOT.right}`} stroke="var(--ink)" strokeWidth="1" />
          {DECADES.map(decade => (
            <g key={decade}>
              <path
                d={`M${PLOT.left} ${plotY(decade)}H${PLOT.right}`}
                stroke="var(--ink)"
                strokeWidth="0.5"
                strokeDasharray="2 4"
              />
              <text x={PLOT.left - 8} y={plotY(decade) + 5} textAnchor="end" fontSize="18" fill="var(--ink)">
                {decade === 0 ? '1' : `10${superscript(decade)}`}
              </text>
            </g>
          ))}
          {PERIOD_MARKS.map(mark => (
            <text
              key={mark}
              x={plotX(mark * SAMPLES_PER_PERIOD)}
              y={PLOT.bottom + 22}
              textAnchor="middle"
              fontSize="18"
              fill="var(--ink)"
            >
              {mark}
            </text>
          ))}
          <text x={PLOT.right} y={PLOT.bottom + 42} textAnchor="end" fontSize="18" className="italic" fill="var(--ink)">
            {t('divergence.laps')}
          </text>
          <text x={PLOT.left + 10} y={plotY(0) - 8} fontSize="18" className="italic" fill="var(--ink)">
            {t('divergence.orbitSize')}
          </text>
          <path d={curve} stroke="var(--rubric)" strokeWidth="1.8" strokeLinejoin="round" />
          <path d={`M${cursor} ${PLOT.top}V${PLOT.bottom}`} stroke="var(--ink)" strokeWidth="1" opacity="0.5" />
        </svg>
      </div>
      <figcaption className="text-lg leading-snug">
        <span className="font-heading text-rubric">{t('plates.four')}.</span>{' '}
        <span className="italic">{t('divergence.caption', { name })}</span>
      </figcaption>
    </figure>
  )
}

function finalFactor({ separation, nudge }: Divergence) {
  return (separation.at(-1) ?? nudge) / nudge
}

function verdictText({ separation }: Divergence, t: Translator<'threeBody'>, factor: string) {
  const lostAt = separation.findIndex(value => value > LOST)

  if (lostAt >= 0) return t('divergence.lost', { laps: Math.max(1, Math.ceil(lostAt / SAMPLES_PER_PERIOD)) })

  return t('divergence.held', { periods: PERIODS, factor })
}

function curveOf({ separation, nudge }: Divergence) {
  const points: string[] = []

  for (let sample = 0; sample < separation.length; sample += STRIDE) {
    const value = Math.max(separation[sample] ?? nudge, 10 ** LOWEST)

    points.push(`${plotX(sample).toFixed(1)} ${plotY(Math.min(Math.log10(value), HIGHEST)).toFixed(1)}`)
  }

  return `M${points.join('L')}`
}

function plotX(sample: number) {
  return PLOT.left + (sample / (SAMPLES_PER_PERIOD * PERIODS)) * (PLOT.right - PLOT.left)
}

function plotY(decade: number) {
  return PLOT.bottom - ((decade - LOWEST) / (HIGHEST - LOWEST)) * (PLOT.bottom - PLOT.top)
}

function superscript(value: number) {
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹'

  return `⁻${digits.charAt(Math.abs(value))}`
}
