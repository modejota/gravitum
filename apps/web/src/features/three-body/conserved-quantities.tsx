'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import { BODY_COUNT, POSITION_STRIDE, type OrbitTrace } from '@gravitum/physics/three-body'
import { useFormatter, useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { lapCursor, lapPath, plotLapY } from '#/features/three-body/lap-chart.ts'
import { LapChart } from '#/features/three-body/lap-chart.tsx'
import { INK_STYLES, ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'

const QUANTITIES = ['momentum', 'angular', 'centre'] as const

type Quantity = (typeof QUANTITIES)[number]

const DECIMALS = { minimumFractionDigits: 3, maximumFractionDigits: 3 } as const

type Series = { readonly bodies: readonly Float64Array[]; readonly total: Float64Array }

function perBody(values: ArrayLike<number>, stride: number, offset: number) {
  return Float64Array.from({ length: values.length / stride }, (_, sample) => values[sample * stride + offset] ?? 0)
}

function seriesOf(quantity: Quantity, trace: OrbitTrace): Series {
  const bodies = [0, 1, 2].map(body => {
    if (quantity === 'momentum') return perBody(trace.momentumX, BODY_COUNT, body)

    if (quantity === 'angular') return perBody(trace.angularMomentum, BODY_COUNT, body)

    return perBody(trace.positions, POSITION_STRIDE, body * 2)
  })

  const total =
    bodies[0]?.map((_, sample) => bodies.reduce((sum, body) => sum + (body[sample] ?? 0), 0)) ?? new Float64Array()

  return { bodies, total: quantity === 'centre' ? total.map(value => value / BODY_COUNT) : total }
}

function rangeOf({ bodies, total }: Series) {
  const everySeries = [...bodies, total]
  const low = Math.min(...everySeries.map(series => Math.min(...series)))
  const high = Math.max(...everySeries.map(series => Math.max(...series)))
  const padding = (high - low) * 0.08 || 1

  return { low: low - padding, high: high + padding }
}

function driftOf({ total }: Series) {
  const first = total[0] ?? 0

  return Math.max(...total.map(value => Math.abs(value - first)))
}

type ConservedQuantitiesProps = { orbit: Orbit; trace: OrbitTrace; time: number }

export function ConservedQuantities({ orbit, trace, time }: ConservedQuantitiesProps) {
  const t = useTranslations('threeBody.conservedChart')
  const plates = useTranslations('threeBody.plates')
  const format = useFormatter()
  const [quantity, setQuantity] = useState<Quantity>('momentum')
  const series = useMemo(() => seriesOf(quantity, trace), [quantity, trace])
  const range = useMemo(() => rangeOf(series), [series])
  const paths = useMemo(() => series.bodies.map(body => lapPath(range, body)), [series, range])
  const totalPath = useMemo(() => lapPath(range, series.total), [series, range])
  const { sample, cursor } = lapCursor(time, orbit.period, series.total.length)
  const choices = useMemo(() => QUANTITIES.map(value => ({ value, label: t(`quantities.${value}.name`) })), [t])

  return (
    <figure className="flex flex-col gap-3">
      <ChoiceGroup
        legend={t('legend')}
        name="conserved-quantity"
        choices={choices}
        value={quantity}
        onChange={setQuantity}
      />
      <LapChart
        ariaLabel={t('chartLabel', { quantity: t(`quantities.${quantity}.name`) })}
        cursor={cursor}
        zeroY={range.low < 0 && range.high > 0 ? plotLapY(range, 0) : undefined}
        oneLapLabel={t('oneLap')}
      >
        {paths.map((path, body) => (
          <path key={ORBIT_INKS[body]} d={path} stroke={ORBIT_INKS[body]} strokeWidth="1.4" strokeLinejoin="round" />
        ))}
        <path d={totalPath} stroke="var(--ink)" strokeWidth="2.2" strokeDasharray="8 5" />
      </LapChart>
      <dl className="grid grid-cols-4 gap-2 text-base tabular-nums">
        {series.bodies.map((body, index) => (
          <div key={ORBIT_INKS[index]}>
            <dt style={INK_STYLES[index]}>{t('body', { number: index + 1 })}</dt>
            <dd>{format.number(body[sample] ?? 0, DECIMALS)}</dd>
          </div>
        ))}
        <div>
          <dt className="italic">{t('total')}</dt>
          <dd>{format.number(series.total[sample] ?? 0, DECIMALS)}</dd>
        </div>
      </dl>
      <figcaption className="text-lg leading-snug">
        <span className="font-heading text-rubric">{plates('four')}.</span>{' '}
        <span className="italic">
          {t(`quantities.${quantity}.caption`, {
            drift: format.number(driftOf(series), { maximumSignificantDigits: 2 }),
          })}
        </span>
      </figcaption>
    </figure>
  )
}
