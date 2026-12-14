import type { Orbit } from '@gravitum/physics/orbits'
import { useFormatter, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Cite } from '#/features/bibliography/citations.tsx'
import type { SourceId } from '#/features/bibliography/sources.ts'
import {
  energyFigures,
  halfLapFigures,
  ORBIT_CONCEPTS,
  periodAfterDoublingDistances,
  periodFigures,
  startFigures,
  triangleFigures,
  type ConceptId,
} from '#/features/three-body/orbit-concepts.ts'
import { PageSection } from '#/features/three-body/page-section.tsx'
import { Link } from '#/i18n/navigation.ts'

export function OrbitConcepts({ orbit, sources }: { orbit: Orbit; sources: readonly SourceId[] }) {
  const t = useTranslations('threeBody.concepts')
  const format = useFormatter()

  const decimals: Decimals = (value, digits = 3) =>
    format.number(value, { minimumFractionDigits: digits, maximumFractionDigits: digits })

  return (
    <PageSection id="concepts-title" title={t('title')}>
      <p className="max-w-[62ch] text-xl leading-relaxed">{t('intro')}</p>
      <ul className="grid grid-cols-1 gap-x-16 gap-y-10 md:grid-cols-2">
        {ORBIT_CONCEPTS[orbit.slug].map(id => (
          <li key={id} className="flex max-w-[62ch] flex-col gap-3 border-t border-ink pt-4">
            <h3 className="font-heading text-2xl">{t(`${id}.title`)}</h3>
            <p className="text-lg leading-relaxed">
              {t.rich(`${id}.body`, {
                ...CONCEPT_VALUES[id](orbit, decimals),
                book: chapterLink('chapter-5'),
                energy: chapterLink('energy'),
                moore: citeOf(sources, 'moore-1993', 'chenciner-montgomery-2000'),
                family: citeOf(sources, 'suvakov-dmitrasinovic-2013'),
                kepler: citeOf(sources, 'kepler-harmonices-mundi'),
              })}
            </p>
          </li>
        ))}
      </ul>
    </PageSection>
  )
}

type Decimals = (value: number, digits?: number) => string

const CONCEPT_VALUES: Record<ConceptId, (orbit: Orbit, decimals: Decimals) => Record<string, string | number>> = {
  force(orbit, decimals) {
    const { side, radius, speed, pair, pull, needed } = triangleFigures(orbit)

    return {
      side: decimals(side),
      pair: decimals(pair),
      pull: decimals(pull),
      speed: decimals(speed),
      radius: decimals(radius, 0),
      needed: decimals(needed),
    }
  },
  rotation(orbit, decimals) {
    return {
      omega: decimals(triangleFigures(orbit).omega),
      period: decimals(orbit.period),
      angular: decimals(startFigures(orbit).angularMomentum),
    }
  },
  choreographyCircle: (orbit, decimals) => ({ delay: decimals(orbit.period / 3) }),
  choreographyEight: (orbit, decimals) => ({ delay: decimals(orbit.period / 3) }),
  scale: (orbit, decimals) => ({
    period: decimals(orbit.period),
    scaled: decimals(periodAfterDoublingDistances(orbit)),
  }),
  halfLap(orbit, decimals) {
    const { time, outerDistance } = halfLapFigures(orbit)

    return { time: decimals(time), outer: decimals(outerDistance) }
  },
  start(orbit, decimals) {
    const { shared, centre, momentum, angularMomentum } = startFigures(orbit)

    return {
      sharedX: decimals(shared.x, 6),
      sharedY: decimals(shared.y, 6),
      centreX: decimals(centre.x, 6),
      centreY: decimals(centre.y, 6),
      momentumX: decimals(momentum.x),
      momentumY: decimals(momentum.y),
      angular: decimals(angularMomentum),
    }
  },
  bound(orbit, decimals) {
    const { total, kinetic, potential, rank } = energyFigures(orbit)

    return {
      total: decimals(total),
      kinetic: decimals(kinetic),
      potential: decimals(potential),
      needed: decimals(-total),
      rank,
    }
  },
  periodRatio(orbit, decimals) {
    const { reference, ratio, similar } = periodFigures(orbit)

    return {
      period: decimals(orbit.period),
      reference: decimals(reference),
      ratio: decimals(ratio, 2),
      similar: similar ? 'yes' : 'no',
    }
  },
}

function chapterLink(chapter: string) {
  return function ChapterLink(children: ReactNode) {
    return (
      <Link href={`/gravity#${chapter}`} className="underline underline-offset-4 hover:text-rubric">
        {children}
      </Link>
    )
  }
}

function citeOf(sources: readonly SourceId[], ...ids: readonly SourceId[]) {
  return function SourceCitation() {
    return <Cite sources={sources} ids={ids} />
  }
}
