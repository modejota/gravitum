'use client'

import {
  isCollision,
  matchingOrbit,
  PERIODIC_ENOUGH,
  SEARCH_HORIZON,
  type Attempt,
  type LaunchVelocity,
} from '@gravitum/physics/explorer'
import type { OrbitSlug } from '@gravitum/physics/orbits'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { z } from 'zod'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { RangeControl } from '#/features/book/range-control.tsx'
import { LaunchSearch, type LaunchView } from '#/features/explorer/launch-search.ts'
import { ReturnMap } from '#/features/explorer/return-map.tsx'
import { CopyLinkButton } from '#/features/three-body/copy-link-button.tsx'
import { PathsPlate } from '#/features/three-body/paths-plate.tsx'
import { Link } from '#/i18n/navigation.ts'
import type { Translator } from '#/i18n/translator.ts'
import { formatQuantity } from '#/lib/format.ts'

const START_NAMES = ['eight', 'butterfly', 'moth'] as const

type Start = (typeof START_NAMES)[number]

const STARTS: Record<Start, LaunchVelocity> = {
  eight: { x: 0.34, y: 0.54 },
  butterfly: { x: 0.3, y: 0.13 },
  moth: { x: 0.46, y: 0.4 },
}

const SPEED_RANGE = { min: 0, max: 0.7, step: 0.0001 } as const

const NEAR_MISS = 0.1

const SharedSpeedSchema = z.string().transform(Number).pipe(z.number().min(0).max(0.7))

const VelocitySchema = z.object({ x: SharedSpeedSchema, y: SharedSpeedSchema })

const SPEED_FORMAT = { minimumFractionDigits: 4, maximumFractionDigits: 4 } as const

const TIME_FORMAT = { maximumFractionDigits: 2 } as const

export function OrbitExplorer({ children }: { children: ReactNode }) {
  const t = useTranslations('explorer')
  const format = useFormatter()
  const params = useSearchParams()
  const startChoices = useMemo(() => START_NAMES.map(value => ({ value, label: t(`starts.${value}`) })), [t])

  const [origin, setOrigin] = useState<LaunchVelocity>(() => {
    const shared = VelocitySchema.safeParse({ x: params.get('vx'), y: params.get('vy') })

    return shared.success ? shared.data : STARTS.eight
  })

  const [search] = useState(() => new LaunchSearch(origin))
  const view = useSyncExternalStore(search.subscribe, search.snapshot, search.snapshot)
  const start = START_NAMES.find(name => isSameVelocity(STARTS[name], view.velocity))

  useEffect(() => {
    search.launch(search.snapshot().velocity)

    return () => search.dispose()
  }, [search])

  const { x: velocityX, y: velocityY } = view.velocity

  useEffect(() => {
    window.history.replaceState(null, '', `?vx=${velocityX.toFixed(6)}&vy=${velocityY.toFixed(6)}`)
  }, [velocityX, velocityY])

  const choose = (next: Start) => {
    setOrigin(STARTS[next])
    search.launch(STARTS[next])
  }

  const refining = view.phase === 'refining'

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
      <div className="flex flex-col gap-8">
        {children}
        <ChoiceGroup legend={t('startLegend')} name="start" choices={startChoices} value={start} onChange={choose} />
        <RangeControl
          label={t('horizontal')}
          valueText={format.number(view.velocity.x, SPEED_FORMAT)}
          {...SPEED_RANGE}
          value={view.velocity.x}
          onChange={x => search.launch({ ...view.velocity, x })}
        />
        <RangeControl
          label={t('vertical')}
          valueText={format.number(view.velocity.y, SPEED_FORMAT)}
          {...SPEED_RANGE}
          value={view.velocity.y}
          onChange={y => search.launch({ ...view.velocity, y })}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => search.refine()}
            disabled={refining}
            className="inline-flex min-h-11 items-center bg-ink px-5 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric disabled:opacity-60"
          >
            {refining ? t('refining') : t('refine')}
          </button>
          <button
            type="button"
            onClick={() => search.launch(origin)}
            className="inline-flex min-h-11 items-center border border-ink px-5 text-lg hover:bg-ink hover:text-paper"
          >
            {t('reset')}
          </button>
        </div>
        <Verdict view={view} />
        <CopyLinkButton />
      </div>
      <div className="flex flex-col gap-10">
        <LaunchPlate view={view} />
        <ReturnMap at={view.velocity} onPick={velocity => search.launch(velocity)} />
      </div>
    </div>
  )
}

function emphasis(children: ReactNode) {
  return <span className="font-heading italic">{children}</span>
}

function orbitLink(slug: OrbitSlug) {
  return function OrbitLink(children: ReactNode) {
    return (
      <Link href={`/orbits/${slug}`} className="text-rubric underline underline-offset-4">
        {children}
      </Link>
    )
  }
}

function isSameVelocity(a: LaunchVelocity, b: LaunchVelocity) {
  return a.x === b.x && a.y === b.y
}

function Verdict({ view }: { view: LaunchView }) {
  const t = useTranslations('explorer')
  const orbits = useTranslations('orbits')
  const format = useFormatter()
  const locale = useLocale()
  const { attempt } = view

  if (!attempt) return <output className="text-xl leading-relaxed">{t('calculating')}</output>

  if (isCollision(attempt)) {
    return (
      <output className="flex flex-col gap-3 text-xl leading-relaxed">
        <span className="font-heading text-2xl text-rubric">{t('collision.title')}</span>
        <span>{t('collision.body', { distance: formatQuantity(attempt.closestApproach, 2, locale) })}</span>
      </output>
    )
  }

  const match = attempt.distance < PERIODIC_ENOUGH ? matchingOrbit(attempt.velocity) : undefined

  return (
    <output className="flex flex-col gap-3 text-xl leading-relaxed">
      <span>
        {t.rich('closest', {
          distance: formatQuantity(attempt.distance, 2, locale),
          time: format.number(attempt.time, TIME_FORMAT),
          value: emphasis,
        })}
      </span>
      <span className="font-heading text-2xl text-rubric">{verdictText(attempt, t)}</span>
      {match && (
        <span>
          {t.rich('resembles', {
            name: orbits(`${match}.name`),
            link: orbitLink(match),
          })}
        </span>
      )}
    </output>
  )
}

function verdictText({ distance }: Attempt, t: Translator<'explorer'>) {
  if (distance < PERIODIC_ENOUGH) return t('verdict.closes')

  if (distance < NEAR_MISS) return t('verdict.near')

  return t('verdict.far', { horizon: String(SEARCH_HORIZON) })
}

function LaunchPlate({ view }: { view: LaunchView }) {
  const t = useTranslations('explorer')

  return (
    <PathsPlate positions={view.attempt?.path} label={t('canvasLabel')} plate={t('plate')} caption={t('caption')} />
  )
}
