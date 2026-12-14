import { ORBIT_SLUGS } from '@gravitum/physics/orbits'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { MainContent } from '#/features/shell/main-content.tsx'
import { OrbitDetailPlaceholder } from '#/features/three-body/orbit-detail-placeholder.tsx'
import { OrbitDetail } from '#/features/three-body/orbit-detail.tsx'
import { orbitFromSlug } from '#/features/three-body/orbit-route.ts'
import { pageAlternates } from '#/i18n/page-metadata.ts'

const PLACEHOLDER = <OrbitDetailPlaceholder />

export function generateStaticParams() {
  return ORBIT_SLUGS.map(slug => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/orbits/[slug]'>): Promise<Metadata> {
  const orbit = orbitFromSlug((await params).slug)
  const [t, locale] = await Promise.all([getTranslations('orbits'), getLocale()])

  return {
    title: t(`${orbit.slug}.name`),
    description: t(`${orbit.slug}.summary`),
    alternates: pageAlternates(`/orbits/${orbit.slug}`, locale),
  }
}

export default function OrbitPage({ params }: PageProps<'/[locale]/orbits/[slug]'>) {
  return (
    <MainContent className="flex-1">
      <Suspense fallback={PLACEHOLDER}>
        <OrbitFromParams params={params} />
      </Suspense>
    </MainContent>
  )
}

async function OrbitFromParams({ params }: Pick<PageProps<'/[locale]/orbits/[slug]'>, 'params'>) {
  const orbit = orbitFromSlug((await params).slug)

  return <OrbitDetail key={orbit.slug} slug={orbit.slug} />
}
