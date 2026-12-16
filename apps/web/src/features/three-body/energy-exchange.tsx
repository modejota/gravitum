'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { energy, type OrbitTrace } from '@gravitum/physics/three-body'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useMemo, type ReactNode } from 'react'

import { lapCursor, lapPath, plotLapY } from '#/features/three-body/lap-chart.ts'
import { LapChart } from '#/features/three-body/lap-chart.tsx'
import { Link } from '#/i18n/navigation.ts'
import { formatQuantity } from '#/lib/format.ts'

const DECIMALS = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const

function quantile(values: Float64Array, fraction: number) {
  const sorted = values.toSorted()

  return sorted[Math.floor(fraction * (sorted.length - 1))] ?? 0
}

function chartOf(orbit: Orbit, { kinetic, potential }: OrbitTrace) {
  const initial = energy(orbit.initial)
  const total = kinetic.map((value, sample) => value + (potential[sample] ?? 0))
  const drift = Math.max(...total.map(value => Math.abs((value - initial) / initial)))
  const low = Math.min(quantile(potential, 0.03), initial)
  const high = Math.max(quantile(kinetic, 0.97), 0)
  const padding = (high - low) * 0.08

  return { initial, drift, kinetic, potential, total, low: low - padding, high: high + padding }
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
  const kineticPath = useMemo(() => lapPath(chart, chart.kinetic), [chart])
  const potentialPath = useMemo(() => lapPath(chart, chart.potential), [chart])
  const totalPath = useMemo(() => lapPath(chart, chart.total), [chart])
  const { sample, cursor } = lapCursor(time, orbit.period, chart.potential.length)
  const kineticNow = chart.kinetic[sample] ?? 0
  const potentialNow = chart.potential[sample] ?? 0

  return (
    <figure className="flex flex-col gap-3">
      <LapChart
        ariaLabel={t('energy.chartLabel', { total: format.number(chart.initial, DECIMALS) })}
        cursor={cursor}
        zeroY={plotLapY(chart, 0)}
        showZeroLabel
        oneLapLabel={t('energy.oneLap')}
      >
        <path d={totalPath} stroke="var(--ink)" strokeWidth="1.4" strokeDasharray="8 5" />
        <path d={potentialPath} stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={kineticPath} stroke="var(--rubric)" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx={cursor} cy={plotLapY(chart, kineticNow)} r="4" fill="var(--rubric)" />
        <circle cx={cursor} cy={plotLapY(chart, potentialNow)} r="4" fill="var(--ink)" />
      </LapChart>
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
