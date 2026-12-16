import { chapterTarget, type ChapterId } from '@gravitum/contracts/tutor'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { PracticeButton } from '#/features/tutor/ask-tutor-button.tsx'

type ChapterProps = {
  id: Exclude<ChapterId, 'history' | 'limits'>
  numeral: string
  title: string
  children: ReactNode
}

export function Chapter({ id, numeral, title, children }: ChapterProps) {
  const t = useTranslations('book')

  return (
    <section
      id={id}
      data-tutor-target={chapterTarget(id)}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-8 border-t border-border"
    >
      <div className="mx-auto flex max-w-330 flex-col gap-6 px-5 py-16 sm:px-8 lg:py-20">
        <div className="flex flex-col gap-10">
          <h2 id={`${id}-title`} className="font-heading text-4xl leading-tight text-balance md:text-5xl">
            <span className="text-rubric">{t('chapter', { numeral })}</span> {title}
          </h2>
          {children}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="font-heading text-xl italic">{t('practicePrompt')}</p>
          <div>
            <PracticeButton quizKey={id} question={t('practiceChapter', { numeral, title })}>
              {t('practice')}
            </PracticeButton>
          </div>
        </div>
      </div>
    </section>
  )
}
