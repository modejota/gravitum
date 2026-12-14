import { measureOrbit, orbitBySlug, ORBITS, type OrbitSlug } from '@gravitum/physics/orbits'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { Suspense, type ReactNode } from 'react'

import { Cite, References } from '#/features/bibliography/citations.tsx'
import type { SourceId } from '#/features/bibliography/sources.ts'
import { DivergenceLab } from '#/features/three-body/divergence-lab.tsx'
import { NudgePrediction } from '#/features/three-body/nudge-prediction.tsx'
import { OrbitConcepts } from '#/features/three-body/orbit-concepts.tsx'
import { OrbitConservation } from '#/features/three-body/orbit-conservation.tsx'
import {
  INK_STYLES,
  MEASURE_FORMAT,
  ORBIT_FACTS,
  ORBIT_INKS,
  orbitSources,
  WATCH_ITEMS,
} from '#/features/three-body/orbit-facts.ts'
import { OrbitIndex } from '#/features/three-body/orbit-index.tsx'
import { orbitOutline } from '#/features/three-body/orbit-outline.ts'
import { OrbitPlaybackProvider } from '#/features/three-body/orbit-playback-provider.tsx'
import { OrbitStage } from '#/features/three-body/orbit-stage.tsx'
import { PageSection } from '#/features/three-body/page-section.tsx'
import { StartingPlate } from '#/features/three-body/starting-plate.tsx'
import { Link } from '#/i18n/navigation.ts'
import { formatQuantity } from '#/lib/format.ts'

const COORDINATE = { minimumFractionDigits: 6, maximumFractionDigits: 6 } as const

export function OrbitDetail({ slug }: { slug: OrbitSlug }) {
  const orbit = orbitBySlug(slug)
  const t = useTranslations('threeBody')
  const orbitText = useTranslations('orbits')
  const format = useFormatter()
  const locale = useLocale()
  const facts = ORBIT_FACTS[orbit.slug]
  const measurements = measureOrbit(orbit)
  const position = ORBITS.indexOf(orbit)
  const sources = orbitSources(facts)

  return (
    <>
      <div className="mx-auto max-w-330 px-5 pt-6 pb-10 sm:px-8">
        <nav aria-label={t('breadcrumb.label')} className="text-base">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
            <li>
              <Link href="/orbits" className="underline-offset-4 hover:text-rubric hover:underline">
                {t('breadcrumb.bookTwo')}
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li>
              <Link
                href="/orbits#gallery"
                scroll={false}
                className="underline-offset-4 hover:text-rubric hover:underline"
              >
                {t('breadcrumb.gallery')}
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li aria-current="page" className="text-ink">
              {orbitText(`${orbit.slug}.name`)}{' '}
              <span className="text-muted-foreground italic">
                · {t('breadcrumb.position', { position: position + 1, total: ORBITS.length })}
              </span>
            </li>
          </ol>
        </nav>
      </div>

      <OrbitPlaybackProvider slug={orbit.slug}>
        <div className="mx-auto grid max-w-330 grid-cols-1 gap-x-16 gap-y-12 px-5 pt-2 pb-14 sm:px-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:pb-16">
          <div className="flex flex-col gap-10 lg:col-start-2 lg:row-start-1">
            <header className="flex flex-col gap-4">
              <h1 className="font-heading text-5xl leading-[1.05] md:text-6xl">{orbitText(`${orbit.slug}.name`)}</h1>
              <p className="max-w-[58ch] text-xl leading-relaxed">{orbitText(`${orbit.slug}.summary`)}</p>
            </header>

            <p className="max-w-[62ch] text-xl leading-relaxed">{orbitText(`${orbit.slug}.story`)}</p>
          </div>
          <div className="flex flex-col gap-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <OrbitStage />
          </div>
          <div className="lg:col-start-2 lg:row-start-2">
            <section aria-labelledby="record-title" className="flex flex-col gap-4">
              <h2 id="record-title" className="font-heading text-3xl">
                {t('detail.recordTitle')}
              </h2>
              <dl className="grid grid-cols-[auto_1fr] text-lg">
                <Entry term={t('detail.discovered')}>
                  {t('detail.discoveredBy', {
                    year: String(orbit.discoveredIn),
                    foundBy: orbitText(`${orbit.slug}.foundBy`),
                  })}
                </Entry>
                <Entry term={t('detail.stability')}>{orbitText(`stability.${orbit.stability}`)}</Entry>
                <Entry term={t('detail.period')}>
                  {format.number(orbit.period, MEASURE_FORMAT)} {t('units.time')}
                </Entry>
                <Entry term={t('detail.energy')}>
                  {format.number(measurements.energy, MEASURE_FORMAT)} {t('units.energy')}
                </Entry>
                <Entry term={t('detail.closestApproach')}>
                  {format.number(measurements.closestApproach, MEASURE_FORMAT)} {t('units.length')}
                </Entry>
                <Entry term={t('detail.closureError')}>
                  {formatQuantity(measurements.closureError, 2, locale)} {t('units.length')}
                </Entry>
              </dl>
              <p className="text-base text-muted-foreground italic">{t('detail.units')}</p>
            </section>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto grid max-w-330 grid-cols-1 gap-x-16 gap-y-12 px-5 py-14 sm:px-8 md:grid-cols-2 lg:py-16">
            <section aria-labelledby="discovery-title" className="flex max-w-[62ch] flex-col gap-4">
              <h2 id="discovery-title" className="font-heading text-3xl">
                {t('detail.discoveryTitle')}
              </h2>
              <p className="text-lg leading-relaxed">
                {orbitText(`discoveries.${facts.discovery}`)}
                <Cite sources={sources} ids={facts.discoverySources} />
              </p>
            </section>

            <section aria-labelledby="watch-title" className="flex max-w-[62ch] flex-col gap-4">
              <h2 id="watch-title" className="font-heading text-3xl">
                {t('detail.watchTitle')}
              </h2>
              <ul className="flex flex-col gap-3 text-lg leading-relaxed">
                {WATCH_ITEMS.map(item => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden className="text-rubric">
                      ✦
                    </span>
                    {orbitText(`${orbit.slug}.watch.${item}`)}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
        <OrbitConservation />
      </OrbitPlaybackProvider>

      <PageSection id="initial-title" title={t('detail.initialTitle')}>
        <div className="grid grid-cols-1 items-start gap-x-16 gap-y-10 lg:grid-cols-[3fr_2fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <p className="max-w-[62ch] text-xl leading-relaxed">{t('detail.initialIntro')}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-base tabular-nums md:text-lg">
                <caption className="sr-only">{t('detail.initialCaption')}</caption>
                <thead>
                  <tr className="border-b border-ink text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 text-left font-normal">
                      {t('detail.body')}
                    </th>
                    <th scope="col" className="py-2 pl-3 font-normal italic">
                      x <Unit name="length" />
                    </th>
                    <th scope="col" className="py-2 pl-3 font-normal italic">
                      y <Unit name="length" />
                    </th>
                    <th scope="col" className="py-2 pl-3 font-normal italic">
                      v<sub>x</sub> <Unit name="velocity" />
                    </th>
                    <th scope="col" className="py-2 pl-3 font-normal italic">
                      v<sub>y</sub> <Unit name="velocity" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orbit.initial.map((body, index) => (
                    <tr key={ORBIT_INKS[index]} className="border-b border-border">
                      <th scope="row" className="py-3 pr-3 text-left font-normal" style={INK_STYLES[index]}>
                        {index + 1}
                      </th>
                      <td className="py-3 pl-3">{format.number(body.position.x, COORDINATE)}</td>
                      <td className="py-3 pl-3">{format.number(body.position.y, COORDINATE)}</td>
                      <td className="py-3 pl-3">{format.number(body.velocity.x, COORDINATE)}</td>
                      <td className="py-3 pl-3">{format.number(body.velocity.y, COORDINATE)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-base text-muted-foreground italic">
              {t.rich('detail.initialSource', {
                cite: citeOf(sources, facts.initialConditionsFrom),
              })}
            </p>
          </div>
          <StartingPlate outline={orbitOutline(orbit)} />
        </div>
      </PageSection>

      <OrbitConcepts orbit={orbit} sources={sources} />

      <section aria-labelledby="nudge-title" className="border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-14 sm:px-8 lg:py-16">
          <h2 id="nudge-title" className="font-heading text-4xl leading-tight md:text-5xl">
            {t('detail.nudgeTitle')}
          </h2>
          <NudgePrediction slug={orbit.slug} stability={orbit.stability}>
            <Suspense fallback={null}>
              <DivergenceLab orbit={orbit} />
            </Suspense>
          </NudgePrediction>
        </div>
      </section>
      <OrbitIndex current={orbit} />

      <References sources={sources} />
    </>
  )
}

function citeOf(sources: readonly SourceId[], id: SourceId) {
  return function SourceCitation() {
    return <Cite sources={sources} id={id} />
  }
}

function Entry({ term, children }: { term: string; children: ReactNode }) {
  return (
    <>
      <dt className="border-b border-border py-2.5 pr-6 text-muted-foreground">{term}</dt>
      <dd className="border-b border-border py-2.5 text-right">{children}</dd>
    </>
  )
}

function Unit({ name }: { name: 'length' | 'velocity' }) {
  const t = useTranslations('threeBody.units')

  return <span className="text-sm not-italic">({t(name)})</span>
}
