'use client'

import { runBinary } from '@gravitum/physics/two-body'
import { useFormatter, useTranslations } from 'next-intl'
import { useDeferredValue, useMemo, useState } from 'react'

import { RangeControl } from '#/features/book/range-control.tsx'
import { PathsPlate } from '#/features/three-body/paths-plate.tsx'

const LAPS = 6

const MASS_RANGE = { min: 0, max: 1, step: 0.05 } as const

const EXACT = 1e-3

const DECIMALS = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const

export function BinaryIntruder() {
  const t = useTranslations('threeBody.twoBody')
  const format = useFormatter()
  const [mass, setMass] = useState(0)
  const deferredMass = useDeferredValue(mass)
  const run = useMemo(() => runBinary(deferredMass, LAPS), [deferredMass])
  const exact = run.farthestPair - run.closestPair < EXACT

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_26rem] lg:gap-16">
      <div className="flex max-w-[62ch] flex-col gap-6 text-xl leading-relaxed">
        <p>{t('intro', { laps: LAPS })}</p>
        <RangeControl
          label={t('massLabel')}
          valueText={t('massValue', { mass: format.number(mass, DECIMALS) })}
          {...MASS_RANGE}
          value={mass}
          onChange={setMass}
        />
        <output className="flex flex-col gap-3" data-testid="two-body-verdict">
          <span className="font-heading text-2xl text-rubric">{exact ? t('exact.title') : t('tangled.title')}</span>
          <span>
            {exact
              ? t('exact.body')
              : t('tangled.body', {
                  closest: format.number(run.closestPair, DECIMALS),
                  farthest: format.number(run.farthestPair, DECIMALS),
                })}
          </span>
        </output>
      </div>
      <PathsPlate positions={run.positions} label={t('canvasLabel')} plate={t('plate')} caption={t('caption')} />
    </div>
  )
}
