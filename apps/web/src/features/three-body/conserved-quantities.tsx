'use client'

import type { Orbit } from '@gravitum/physics/orbits'
import type { OrbitTrace } from '@gravitum/physics/three-body'
import { useFormatter, useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { INK_STYLES, ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'

const PLOT = { left: 64, right: 588, top: 14, bottom: 196 }

const POINTS = 360

const QUANTITIES = ['momentum', 'angular', 'centre'] as const

type Quantity = (typeof QUANTITIES)[number]

const DECIMALS = { minimumFractionDigits: 3, maximumFractionDigits: 3 } as const

type Series = { readonly bodies: readonly Float64Array[]; readonly total: Float64Array }

function perBody(values: ArrayLike<number>, stride: number, offset: number) {
  return Float64Array.from({ length: values.length / stride }, (_, sample) => values[sample * stride + offset] ?? 0)
}

function seriesOf(quantity: Quantity, trace: OrbitTrace): Series {
  const bodies = [0, 1, 2].map(body => {
    if (quantity === 'momentum') return perBody(trace.momentumX, 3, body)

    if (quantity === 'angular') return perBody(trace.angularMomentum, 3, body)

    return perBody(trace.positions, 6, body * 2)
  })

  const total =
    bodies[0]?.map((_, sample) => bodies.reduce((sum, body) => sum + (body[sample] ?? 0), 0)) ?? new Float64Array()

  return { bodies, total: quantity === 'centre' ? total.map(value => value / 3) : total }
}

function rangeOf({ bodies, total }: Series) {
  const everySeries = [...bodies, total]
  const low = Math.min(...everySeries.map(series => Math.min(...series)))
  const high = Math.max(...everySeries.map(series => Math.max(...series)))
  const padding = (high - low) * 0.08 || 1

  return { low: low - padding, high: high + padding }
}

type Range = ReturnType<typeof rangeOf>

function plotY({ low, high }: Range, value: number) {
  return PLOT.bottom - ((value - low) / (high - low)) * (PLOT.bottom - PLOT.top)
}

function plotX(fraction: number) {
  return PLOT.left + fraction * (PLOT.right - PLOT.left)
}

function pathOf(range: Range, values: Float64Array) {
  const points = Array.from({ length: POINTS + 1 }, (_, step) => {
    const fraction = step / POINTS
    const value = values[Math.round(fraction * (values.length - 1))] ?? 0

    return `${plotX(fraction).toFixed(1)} ${plotY(range, value).toFixed(1)}`
  })

  return `M${points.join('L')}`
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
  const paths = useMemo(() => series.bodies.map(body => pathOf(range, body)), [series, range])
  const totalPath = useMemo(() => pathOf(range, series.total), [series, range])
  const fraction = (time % orbit.period) / orbit.period
  const sample = Math.round(fraction * (series.total.length - 1))
  const cursor = plotX(fraction)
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
      <div className="plate-mark px-3 py-4 sm:px-5">
        <svg
          role="img"
          aria-label={t('chartLabel', { quantity: t(`quantities.${quantity}.name`) })}
          viewBox="0 0 600 230"
          className="w-full"
          fill="none"
        >
          <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.bottom}H${PLOT.right}`} stroke="var(--ink)" strokeWidth="1" />
          {range.low < 0 && range.high > 0 && (
            <path
              d={`M${PLOT.left} ${plotY(range, 0)}H${PLOT.right}`}
              stroke="var(--ink)"
              strokeWidth="0.5"
              strokeDasharray="2 4"
            />
          )}
          {paths.map((path, body) => (
            <path key={ORBIT_INKS[body]} d={path} stroke={ORBIT_INKS[body]} strokeWidth="1.4" strokeLinejoin="round" />
          ))}
          <path d={totalPath} stroke="var(--ink)" strokeWidth="2.2" strokeDasharray="8 5" />
          <path d={`M${cursor} ${PLOT.top}V${PLOT.bottom}`} stroke="var(--rubric)" strokeWidth="1" opacity="0.6" />
          <text x={PLOT.right} y={PLOT.bottom + 26} textAnchor="end" fontSize="16" className="italic" fill="var(--ink)">
            {t('oneLap')}
          </text>
        </svg>
      </div>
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
