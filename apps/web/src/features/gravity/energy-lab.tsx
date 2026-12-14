'use client'

import { circularSpeed, EARTH, escapeSpeed, kineticEnergy, potentialEnergy } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { LEAD_TAG } from '#/features/book/lead-tag.tsx'
import { RangeControl } from '#/features/book/range-control.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

const MEGA = 1e6

const KILO = 1000

const SPEED_RANGE = { min: 0, max: 13, step: 0.1 }

const TOP_ENERGY = 90

const BOTTOM_ENERGY = -70

const PLOT = { top: 30, bottom: 215 }

const PIXELS_PER_ENERGY = (PLOT.bottom - PLOT.top) / (TOP_ENERGY - BOTTOM_ENERGY)

const ZERO_Y = PLOT.top + TOP_ENERGY * PIXELS_PER_ENERGY

const BAR_WIDTH = 90

const CIRCULAR_KMS = circularSpeed(EARTH.mass, EARTH.radius) / KILO

const ESCAPE_KMS = escapeSpeed(EARTH.mass, EARTH.radius) / KILO

const POTENTIAL = potentialEnergy(EARTH.mass, 1, EARTH.radius) / MEGA

function bar(value: number) {
  const height = Math.abs(value) * PIXELS_PER_ENERGY

  return { y: value >= 0 ? ZERO_Y - height : ZERO_Y, height }
}

export function EnergyLab() {
  const t = useTranslations('gravity.energyLab')
  const locale = useAppLocale()
  const [speed, setSpeed] = useState(8)
  const kinetic = kineticEnergy(1, speed * KILO) / MEGA
  const total = kinetic + POTENTIAL
  const free = total >= 0

  const format = (value: number, digits = 3) => formatQuantity(value, digits, locale)

  const verdict = t(free ? 'free' : 'bound', { speed: format(speed) })

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="plate-mark self-start p-6 sm:p-8">
        <svg
          role="img"
          aria-label={t('label', {
            speed: format(speed),
            kinetic: format(kinetic),
            potential: format(POTENTIAL),
            total: format(total),
          })}
          viewBox="0 0 400 250"
          className="w-full"
          fill="none"
        >
          <path d={`M22 ${ZERO_Y}H392`} stroke="var(--ink)" strokeWidth="1" />
          <text x="6" y={ZERO_Y + 5} fontSize="15" className="italic" fill="var(--ink)">
            0
          </text>
          <rect x="42" width={BAR_WIDTH} {...bar(kinetic)} fill="var(--rubric)" />
          <rect
            x="162"
            width={BAR_WIDTH}
            {...bar(POTENTIAL)}
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth="1.4"
          />
          <rect
            x="282"
            width={BAR_WIDTH}
            {...bar(total)}
            fill={free ? 'var(--rubric)' : 'none'}
            fillOpacity="0.25"
            stroke="var(--ink)"
            strokeWidth="1.4"
            strokeDasharray="6 4"
          />
          <text x="87" y="242" textAnchor="middle" fontSize="16" fill="var(--ink)">
            {t('kinetic')}
          </text>
          <text x="207" y="242" textAnchor="middle" fontSize="16" fill="var(--ink)">
            {t('potential')}
          </text>
          <text x="327" y="242" textAnchor="middle" fontSize="16" className="italic" fill="var(--ink)">
            {t('total')}
          </text>
        </svg>
      </div>

      <div className="flex flex-col gap-6">
        <RangeControl
          label={t('speed')}
          valueText={`${format(speed)} km/s`}
          {...SPEED_RANGE}
          value={speed}
          onChange={setSpeed}
        />
        <dl className="grid grid-cols-3 gap-2 text-base tabular-nums">
          <div>
            <dt className="text-rubric">{t('kinetic')}</dt>
            <dd>{format(kinetic)} MJ/kg</dd>
          </div>
          <div>
            <dt>{t('potential')}</dt>
            <dd>{format(POTENTIAL)} MJ/kg</dd>
          </div>
          <div>
            <dt className="italic">{t('total')}</dt>
            <dd>{format(total)} MJ/kg</dd>
          </div>
        </dl>
        <p data-testid="energy-verdict" className="border-y border-border py-5 font-heading text-2xl leading-snug">
          {verdict}
        </p>
        <ul className="flex flex-col gap-2 text-lg leading-relaxed">
          <li>{t.rich('circular', { ...LEAD_TAG, circular: format(CIRCULAR_KMS, 2) })}</li>
          <li>{t.rich('escape', { ...LEAD_TAG, escape: format(ESCAPE_KMS) })}</li>
        </ul>
      </div>
    </div>
  )
}
