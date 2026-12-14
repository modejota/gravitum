import { useLocale, useTranslations } from 'next-intl'

import { SourceEntry } from '#/features/bibliography/citations.tsx'
import { SOURCE_IDS, SOURCES, TOPICS } from '#/features/bibliography/sources.ts'
import { MainContent } from '#/features/shell/main-content.tsx'

function surnameFirst(authors: readonly string[]) {
  return (authors[0] ?? '').replace(/^(\p{Lu}[.-]+\s*)+/u, '')
}

export function Bibliography() {
  const t = useTranslations('bibliography')
  const locale = useLocale()

  const entries = SOURCE_IDS.toSorted((a, b) =>
    surnameFirst(SOURCES[a].authors).localeCompare(surnameFirst(SOURCES[b].authors), locale),
  )

  return (
    <MainContent className="mx-auto flex w-full max-w-330 flex-1 flex-col gap-12 px-5 pt-10 pb-20 sm:px-8 lg:pt-14">
      <header className="flex flex-col gap-5">
        <h1 className="font-heading text-5xl leading-[1.05] md:text-6xl">{t('title')}</h1>
        <p className="max-w-[62ch] text-xl leading-relaxed">{t('intro')}</p>
      </header>
      {TOPICS.map(topic => (
        <section
          key={topic}
          aria-labelledby={`topic-${topic}`}
          className="flex flex-col gap-5 border-t border-border pt-8"
        >
          <h2 id={`topic-${topic}`} className="font-heading text-3xl md:text-4xl">
            {t(`topics.${topic}`)}
          </h2>
          <ul className="flex flex-col gap-3 text-lg leading-relaxed">
            {entries
              .filter(id => SOURCES[id].topic === topic)
              .map(id => (
                <li key={id} className="max-w-[80ch] border-b border-border pb-3">
                  <SourceEntry id={id} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </MainContent>
  )
}
