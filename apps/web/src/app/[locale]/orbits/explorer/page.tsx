import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { References } from '#/features/bibliography/citations.tsx'
import { citeTag } from '#/features/bibliography/cite-tag.tsx'
import { defineSources } from '#/features/bibliography/sources.ts'
import { OrbitExplorer } from '#/features/explorer/orbit-explorer.tsx'
import { MainContent } from '#/features/shell/main-content.tsx'
import { Link } from '#/i18n/navigation.ts'
import { pageMetadata } from '#/i18n/page-metadata.ts'

export function generateMetadata() {
  return pageMetadata('explorer')
}

const SOURCES = defineSources(['suvakov-dmitrasinovic-2013', 'li-liao-2017'])

const suvakovCite = citeTag(SOURCES, 'suvakov-dmitrasinovic-2013')

const liliaoCite = citeTag(SOURCES, 'li-liao-2017')

export default async function ExplorerPage() {
  const [t, book] = await Promise.all([getTranslations('explorer'), getTranslations('threeBody.breadcrumb')])

  return (
    <MainContent className="flex-1">
      <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 pt-6 pb-16 sm:px-8 lg:pb-20">
        <nav aria-label={book('label')} className="text-base">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
            <li>
              <Link href="/orbits" className="underline-offset-4 hover:text-rubric hover:underline">
                {book('bookTwo')}
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li aria-current="page" className="text-ink">
              {t('title')}
            </li>
          </ol>
        </nav>
        <Suspense>
          <OrbitExplorer>
            <header className="flex max-w-[64ch] flex-col gap-5">
              <h1 className="font-heading text-5xl leading-[1.05] text-balance md:text-6xl">{t('title')}</h1>
              <p className="text-xl leading-relaxed">{t.rich('intro', { suvakov: suvakovCite })}</p>
              <p className="text-xl leading-relaxed">{t.rich('guide', { liliao: liliaoCite })}</p>
            </header>
          </OrbitExplorer>
        </Suspense>
      </div>
      <References sources={SOURCES} />
    </MainContent>
  )
}
