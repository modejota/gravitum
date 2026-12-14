import { ORBITS, type Orbit } from '@gravitum/physics/orbits'
import { useTranslations } from 'next-intl'

import { ORBIT_INKS } from '#/features/three-body/orbit-facts.ts'
import { OUTLINES } from '#/features/three-body/orbit-outlines.ts'
import { Link } from '#/i18n/navigation.ts'
import { ArrowIcon } from '#/lib/arrow-icon.tsx'

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const

export function OrbitIndex({ current }: { current: Orbit }) {
  const t = useTranslations('threeBody.detail')
  const orbitText = useTranslations('orbits')
  const position = ORBITS.indexOf(current)
  const previous = ORBITS.at(position - 1) ?? current
  const next = ORBITS.at((position + 1) % ORBITS.length) ?? current

  return (
    <nav aria-labelledby="orbit-index-title" className="border-t border-border">
      <div className="mx-auto flex max-w-330 flex-col gap-8 px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 id="orbit-index-title" className="font-heading text-3xl">
            {t('indexTitle')}
          </h2>
          <div className="flex gap-3">
            <NeighbourLink orbit={previous} label={t('previous')} direction="previous" />
            <NeighbourLink orbit={next} label={t('next')} direction="next" />
          </div>
        </div>
        <ol className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-6 sm:gap-x-5">
          {ORBITS.map((orbit, index) => {
            const outline = OUTLINES[orbit.slug]
            const isCurrent = orbit === current

            return (
              <li key={orbit.slug} className="min-w-0">
                <Link
                  href={`/orbits/${orbit.slug}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className="group flex h-full flex-col gap-2 py-1 aria-[current=page]:pointer-events-none"
                >
                  <span className="flex items-baseline justify-between font-heading text-base text-muted-foreground group-aria-[current=page]:text-rubric">
                    <span aria-hidden>{NUMERALS[index]}</span>
                    {isCurrent && <span aria-hidden>✦</span>}
                  </span>
                  <span className="plate-mark block border-b-[3px] border-transparent p-2 transition-[translate,border-color] duration-200 group-hover:-translate-y-0.5 group-hover:border-ink group-focus-visible:-translate-y-0.5 group-focus-visible:border-ink group-aria-[current=page]:border-rubric motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-visible:translate-y-0 sm:p-3">
                    <svg
                      aria-hidden
                      viewBox={outline.viewBox}
                      className="aspect-square w-full opacity-60 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-[current=page]:opacity-100 motion-reduce:transition-none"
                      fill="none"
                    >
                      {outline.paths.map((path, body) => (
                        <path key={ORBIT_INKS[body]} d={path} stroke={ORBIT_INKS[body]} strokeWidth="1" />
                      ))}
                    </svg>
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span className="font-heading text-lg group-hover:text-rubric group-aria-[current=page]:text-rubric sm:text-xl">
                      {orbitText(`${orbit.slug}.name`)}
                    </span>
                    <span className="text-base text-muted-foreground italic">{orbit.discoveredIn}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </div>
    </nav>
  )
}

function NeighbourLink({ orbit, label, direction }: { orbit: Orbit; label: string; direction: 'previous' | 'next' }) {
  const orbitText = useTranslations('orbits')
  const isPrevious = direction === 'previous'

  return (
    <Link
      href={`/orbits/${orbit.slug}`}
      prefetch
      aria-label={`${label}: ${orbitText(`${orbit.slug}.name`)}`}
      className="group inline-flex min-h-12 items-center gap-3 border border-ink/30 px-4 hover:border-ink hover:bg-plate"
    >
      {isPrevious && (
        <ArrowIcon className="size-5 shrink-0 rotate-180 transition-transform duration-200 group-hover:-translate-x-1 motion-reduce:transition-none" />
      )}
      <span className="text-base italic">{label}</span>
      {!isPrevious && (
        <ArrowIcon className="size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
      )}
    </Link>
  )
}
