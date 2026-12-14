'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { energy, type OrbitTrace } from '@gravitum/physics/three-body'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useMemo, type ReactNode } from 'react'

import { Link } from '#/i18n/navigation.ts'
import { formatQuantity } from '#/lib/format.ts'

const PLOT = { left: 64, right: 588, top: 14, bottom: 196 }

const POINTS = 360

const DECIMALS = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const

type EnergyChart = {
  readonly initial: number
  readonly drift: number
  readonly kinetic: Float64Array
  readonly potential: Float64Array
  readonly total: Float64Array
  readonly low: number
  readonly high: number
}

function quantile(values: Float64Array, fraction: number) {
  const sorted = values.toSorted()

  return sorted[Math.floor(fraction * (sorted.length - 1))] ?? 0
}

function chartOf(orbit: Orbit, { kinetic, potential }: OrbitTrace): EnergyChart {
  const initial = energy(orbit.initial)
  const total = kinetic.map((value, sample) => value + (potential[sample] ?? 0))
  const drift = Math.max(...total.map(value => Math.abs((value - initial) / initial)))
  const low = Math.min(quantile(potential, 0.03), initial)
  const high = Math.max(quantile(kinetic, 0.97), 0)
  const padding = (high - low) * 0.08

  return { initial, drift, kinetic, potential, total, low: low - padding, high: high + padding }
}

function plotY(chart: EnergyChart, value: number) {
  const clamped = Math.min(chart.high, Math.max(chart.low, value))

  return PLOT.bottom - ((clamped - chart.low) / (chart.high - chart.low)) * (PLOT.bottom - PLOT.top)
}

function plotX(fraction: number) {
  return PLOT.left + fraction * (PLOT.right - PLOT.left)
}

function pathOf(chart: EnergyChart, values: Float64Array) {
  const points = Array.from({ length: POINTS + 1 }, (_, step) => {
    const fraction = step / POINTS
    const value = values[Math.round(fraction * (values.length - 1))] ?? 0

    return `${plotX(fraction).toFixed(1)} ${plotY(chart, value).toFixed(1)}`
  })

  return `M${points.join('L')}`
}

function energyLink(children: ReactNode) {
  return (
    <Link href="/gravity#energy" className="underline underline-offset-4 hover:text-rubric">
      {children}
    </Link>
  )
}

type EnergyExchangeProps = { orbit: Orbit; trace: OrbitTrace; time: number }

export function EnergyExchange({ orbit, trace, time }: EnergyExchangeProps) {
  const t = useTranslations('threeBody')
  const format = useFormatter()
  const locale = useLocale()
  const chart = useMemo(() => chartOf(orbit, trace), [orbit, trace])
  const kineticPath = useMemo(() => pathOf(chart, chart.kinetic), [chart])
  const potentialPath = useMemo(() => pathOf(chart, chart.potential), [chart])
  const totalPath = useMemo(() => pathOf(chart, chart.total), [chart])
  const fraction = (time % orbit.period) / orbit.period
  const sample = Math.round(fraction * (chart.potential.length - 1))
  const kineticNow = chart.kinetic[sample] ?? 0
  const potentialNow = chart.potential[sample] ?? 0
  const cursor = plotX(fraction)

  return (
    <figure className="flex flex-col gap-3">
      <div className="plate-mark px-3 py-4 sm:px-5">
        <svg
          role="img"
          aria-label={t('energy.chartLabel', { total: format.number(chart.initial, DECIMALS) })}
          viewBox="0 0 600 230"
          className="w-full"
          fill="none"
        >
          <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.bottom}H${PLOT.right}`} stroke="var(--ink)" strokeWidth="1" />
          <path
            d={`M${PLOT.left} ${plotY(chart, 0)}H${PLOT.right}`}
            stroke="var(--ink)"
            strokeWidth="0.5"
            strokeDasharray="2 4"
          />
          <text x={PLOT.left - 8} y={plotY(chart, 0) + 5} textAnchor="end" fontSize="16" fill="var(--ink)">
            0
          </text>
          <path d={totalPath} stroke="var(--ink)" strokeWidth="1.4" strokeDasharray="8 5" />
          <path d={potentialPath} stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d={kineticPath} stroke="var(--rubric)" strokeWidth="1.8" strokeLinejoin="round" />
          <path d={`M${cursor} ${PLOT.top}V${PLOT.bottom}`} stroke="var(--rubric)" strokeWidth="1" opacity="0.6" />
          <circle cx={cursor} cy={plotY(chart, kineticNow)} r="4" fill="var(--rubric)" />
          <circle cx={cursor} cy={plotY(chart, potentialNow)} r="4" fill="var(--ink)" />
          <text x={PLOT.right} y={PLOT.bottom + 26} textAnchor="end" fontSize="16" className="italic" fill="var(--ink)">
            {t('energy.oneLap')}
          </text>
        </svg>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-base tabular-nums">
        <div>
          <dt className="text-rubric">{t('energy.kinetic')}</dt>
          <dd>{format.number(kineticNow, DECIMALS)}</dd>
        </div>
        <div>
          <dt>{t('energy.potential')}</dt>
          <dd>{format.number(potentialNow, DECIMALS)}</dd>
        </div>
        <div>
          <dt className="italic">{t('energy.total')}</dt>
          <dd>{format.number(kineticNow + potentialNow, DECIMALS)}</dd>
        </div>
      </dl>
      <figcaption className="text-lg leading-snug">
        <span className="font-heading text-rubric">{t('plates.two')}.</span>{' '}
        <span className="italic">
          {t.rich('energy.caption', {
            drift: formatQuantity(chart.drift, 1, locale),
            link: energyLink,
          })}
        </span>
      </figcaption>
    </figure>
  )
}
