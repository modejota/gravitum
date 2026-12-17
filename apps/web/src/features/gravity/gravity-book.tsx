import { useTranslations } from 'next-intl'

import { References } from '#/features/bibliography/citations.tsx'
import { Plate } from '#/features/book/plate.tsx'
import { AppleAndMoonPlate } from '#/features/gravity/apple-and-moon-plate.tsx'
import { BOOK_SOURCES } from '#/features/gravity/book-sources.ts'
import { ChapterFive } from '#/features/gravity/chapter-five.tsx'
import { ChapterFour } from '#/features/gravity/chapter-four.tsx'
import { ChapterOne } from '#/features/gravity/chapter-one.tsx'
import { ChapterThree } from '#/features/gravity/chapter-three.tsx'
import { ChapterTwo } from '#/features/gravity/chapter-two.tsx'
import { CHAPTERS } from '#/features/gravity/chapters.ts'
import { EnergyChapter } from '#/features/gravity/energy-chapter.tsx'
import { HistorySection } from '#/features/gravity/history-section.tsx'
import { LimitsSection } from '#/features/gravity/limits-section.tsx'
import { AssessmentInvitation } from '#/features/shell/assessment-invitation.tsx'
import { MainContent } from '#/features/shell/main-content.tsx'

export function GravityBook() {
  const t = useTranslations('gravity.hero')
  const chapters = useTranslations('chapters')

  return (
    <MainContent className="flex-1">
      <div className="mx-auto grid max-w-330 grid-cols-1 gap-10 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[6fr_5fr] lg:gap-16 lg:pt-14 lg:pb-20">
        <section aria-labelledby="book-title" className="flex flex-col gap-6 lg:pt-4">
          <h1 id="book-title" className="font-heading text-5xl leading-[1.05] text-balance md:text-6xl">
            {t('title')}
          </h1>
          <p className="max-w-[58ch] text-xl leading-relaxed">{t('lead')}</p>
          <nav aria-label={t('chapters')} className="border-t border-border pt-4">
            <ol className="flex flex-col">
              {CHAPTERS.map(chapter => (
                <li key={chapter.id} className="border-b border-border">
                  <a href={`#${chapter.id}`} className="flex items-baseline gap-4 py-2.5 text-lg hover:text-rubric">
                    <span className="w-10 shrink-0 font-heading text-rubric">
                      {chapter.numeral && `${chapter.numeral}.`}
                    </span>
                    {chapters(chapter.id)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </section>
        <Plate figure={t('plate')} caption={t('plateCaption')}>
          <AppleAndMoonPlate />
        </Plate>
      </div>

      <ChapterOne />
      <ChapterTwo />
      <ChapterThree />
      <ChapterFour />
      <ChapterFive />
      <EnergyChapter />
      <HistorySection />
      <LimitsSection />
      <AssessmentInvitation />
      <References sources={BOOK_SOURCES} />
    </MainContent>
  )
}
