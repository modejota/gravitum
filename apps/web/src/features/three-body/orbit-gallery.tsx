'use client'

import type { OrbitSlug } from '@gravitum/physics/orbits'
import { useFormatter, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { useGalleryMemory } from '#/features/three-body/gallery-memory.ts'
import { GALLERY_ORDERS, STABILITY_FILTERS, visibleOrbits } from '#/features/three-body/gallery-view.ts'
import { MEASURE_FORMAT, ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import type { OrbitOutline } from '#/features/three-body/orbit-outline.ts'
import { Link } from '#/i18n/navigation.ts'
import { ArrowIcon } from '#/lib/arrow-icon.tsx'

type OrbitGalleryProps = { outlines: Record<OrbitSlug, OrbitOutline> }

export function OrbitGallery({ outlines }: OrbitGalleryProps) {
  const t = useTranslations('threeBody.gallery')
  const units = useTranslations('threeBody.units')
  const orbitText = useTranslations('orbits')
  const format = useFormatter()
  const filterChoices = useMemo(() => STABILITY_FILTERS.map(value => ({ value, label: t(`filter.${value}`) })), [t])
  const orderChoices = useMemo(() => GALLERY_ORDERS.map(value => ({ value, label: t(`order.${value}`) })), [t])
  const { view, returnPoint, changeView, leaveFor } = useGalleryMemory()
  const returnLinkRef = useRef<HTMLAnchorElement>(null)
  const orbits = visibleOrbits(view)

  useEffect(() => {
    if (!returnPoint) return

    window.scrollTo(0, returnPoint.scrollY)
    returnLinkRef.current?.focus({ preventScroll: true })
  }, [returnPoint])

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-10">
          <ChoiceGroup
            legend={t('filterLegend')}
            name="orbit-filter"
            choices={filterChoices}
            value={view.filter}
            onChange={filter => changeView({ filter, order: view.order })}
          />
          <ChoiceGroup
            legend={t('orderLegend')}
            name="orbit-order"
            choices={orderChoices}
            value={view.order}
            onChange={order => changeView({ filter: view.filter, order })}
          />
        </div>
        <p className="text-base text-muted-foreground italic">{t('unitsNote')}</p>
      </div>

      <p aria-live="polite" className="sr-only">
        {t('count', { count: orbits.length })}
      </p>

      <ul aria-label={t('listLabel')} className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {orbits.map(orbit => {
          const outline = outlines[orbit.slug]

          return (
            <li key={orbit.slug}>
              <Link
                ref={orbit.slug === returnPoint?.slug ? returnLinkRef : undefined}
                href={`/orbits/${orbit.slug}`}
                onClick={() => leaveFor(orbit.slug)}
                className="group flex cursor-pointer flex-col gap-4"
              >
                <span className="plate-mark block p-5 transition-[translate,box-shadow,border-color] duration-200 group-hover:-translate-y-1 group-hover:border-ink group-hover:shadow-[0_6px_0_0_var(--color-ink)] group-focus-visible:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 sm:p-7">
                  <svg aria-hidden viewBox={outline.viewBox} className="aspect-square w-full" fill="none">
                    {outline.paths.map((path, body) => (
                      <path key={ORBIT_INKS[body]} d={path} stroke={ORBIT_INKS[body]} strokeWidth="0.55" />
                    ))}
                    {outline.starts.map((start, body) => (
                      <circle key={ORBIT_INKS[body]} cx={start.x} cy={start.y} r="1.6" fill={ORBIT_INKS[body]} />
                    ))}
                  </svg>
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-heading text-3xl group-hover:text-rubric">
                    {orbitText(`${orbit.slug}.name`)}
                  </span>
                  <span className="text-lg leading-snug">{orbitText(`${orbit.slug}.summary`)}</span>
                  <span className="text-base text-muted-foreground italic">
                    {t('meta', {
                      year: String(orbit.discoveredIn),
                      stability: orbitText(`stability.${orbit.stability}`),
                      period: `${format.number(orbit.period, MEASURE_FORMAT)} ${units('time')}`,
                    })}
                  </span>
                  <span className="mt-2 inline-flex items-center gap-2 text-lg text-rubric underline-offset-4 group-hover:underline">
                    {t('open')}
                    <ArrowIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1.5 motion-reduce:transition-none" />
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
