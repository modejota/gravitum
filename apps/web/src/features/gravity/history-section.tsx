import { useTranslations } from 'next-intl'

import { Cite } from '#/features/bibliography/citations.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { BOOK_SOURCES } from '#/features/gravity/book-sources.ts'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { chapterTarget } from '#/features/labs/targets.ts'

const HISTORY = [
  { year: '1609–1619', event: 'kepler', sources: ['kepler-astronomia-nova', 'kepler-harmonices-mundi'] },
  { year: '1638', event: 'galileo', sources: ['galileo-discorsi'] },
  { year: '1666', event: 'newton', sources: ['stukeley-memoirs'] },
  { year: '1684', event: 'halley', sources: ['newton-principia'] },
  { year: '1687', event: 'principia', sources: ['newton-principia'] },
  { year: '1798', event: 'cavendish', sources: ['cavendish-1798'] },
  { year: '1846', event: 'leVerrier', sources: ['galle-1846'] },
  { year: '1915', event: 'einstein', sources: ['einstein-1915'] },
] as const satisfies readonly {
  year: string
  event: string
  sources: readonly (typeof BOOK_SOURCES)[number][]
}[]

export function HistorySection() {
  const t = useTranslations('gravity.history')
  const chapters = useTranslations('chapters')

  return (
    <section
      id="history"
      data-tutor-target={chapterTarget('history')}
      aria-labelledby="history-title"
      className="scroll-mt-8 border-t border-border"
    >
      <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
        <h2 id="history-title" className="font-heading text-4xl md:text-5xl">
          {chapters('history')}
        </h2>
        <ol className="grid grid-cols-1 gap-x-14 gap-y-8 md:grid-cols-2">
          {HISTORY.map(entry => (
            <li key={entry.year} className="flex flex-col gap-2 border-t border-border pt-4">
              <span className="font-heading text-3xl text-rubric">{entry.year}</span>
              <p className="max-w-[56ch] text-lg leading-relaxed">
                {t(`events.${entry.event}`)}
                <Cite sources={BOOK_SOURCES} ids={entry.sources} />
              </p>
            </li>
          ))}
        </ol>
        <Scholium title={t('scholiumTitle')}>{t.rich('scholium', BOOK_TAGS)}</Scholium>
      </div>
    </section>
  )
}
