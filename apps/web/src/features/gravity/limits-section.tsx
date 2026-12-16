import { chapterTarget } from '@gravitum/contracts/tutor'
import { useTranslations } from 'next-intl'

import { ActionLink } from '#/features/book/action-link.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'

export function LimitsSection() {
  const t = useTranslations('gravity.limits')
  const chapters = useTranslations('chapters')

  return (
    <section
      id="limits"
      data-tutor-target={chapterTarget('limits')}
      aria-labelledby="limits-title"
      className="scroll-mt-8 border-t border-border"
    >
      <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
        <h2 id="limits-title" className="font-heading text-4xl text-balance md:text-5xl">
          {chapters('limits')}
        </h2>
        <div className="grid grid-cols-1 gap-5 text-lg leading-relaxed lg:grid-cols-2 lg:gap-14">
          <p className="max-w-[62ch]">{t.rich('first', BOOK_TAGS)}</p>
          <p className="max-w-[62ch]">{t('second')}</p>
        </div>
        <div className="flex flex-col gap-6 border-t border-border pt-8 lg:flex-row lg:items-center lg:justify-between lg:gap-14">
          <p className="max-w-[44ch] font-heading text-2xl leading-snug text-balance italic md:text-3xl">
            {t('aside')}
          </p>
          <ActionLink href="/orbits" className="shrink-0 lg:self-auto">
            {t('next')}
          </ActionLink>
        </div>
      </div>
    </section>
  )
}
