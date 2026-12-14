'use client'

import { useTranslations } from 'next-intl'

import { ActionLink } from '#/features/book/action-link.tsx'
import { MainContent } from '#/features/shell/main-content.tsx'

export default function LocaleError({
  reset,
}: {
  readonly error: Error & { digest?: string }
  readonly reset: () => void
}) {
  const t = useTranslations('shell.error')

  return (
    <MainContent className="mx-auto flex w-full max-w-330 flex-1 flex-col items-start justify-center gap-6 px-5 py-24 sm:px-8">
      <h1 className="font-heading text-4xl md:text-5xl">{t('title')}</h1>
      <p className="max-w-[56ch] text-xl leading-relaxed">{t('body')}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center bg-ink px-5 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric"
        >
          {t('retry')}
        </button>
        <ActionLink href="/">{t('home')}</ActionLink>
      </div>
    </MainContent>
  )
}
