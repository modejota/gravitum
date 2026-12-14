'use client'

import { useTranslations } from 'next-intl'
import type { Ref } from 'react'

import { useTutorAi, useTutorControls } from '#/features/tutor/tutor-context.ts'

export function TutorLauncher({ ref }: { ref: Ref<HTMLButtonElement> }) {
  const t = useTranslations('tutor.launcher')
  const { open, show } = useTutorControls()
  const ai = useTutorAi()

  return (
    <button
      ref={ref}
      type="button"
      hidden={open}
      onClick={show}
      aria-keyshortcuts="Alt+T"
      title={t('title')}
      className="fixed right-3 bottom-3 z-40 inline-flex size-12 items-center justify-center bg-ink text-lg text-paper shadow-[0_6px_24px_-8px_rgb(28_25_21/0.6)] hover:bg-rubric focus-visible:bg-rubric sm:right-5 sm:bottom-5 sm:size-14"
    >
      <span aria-hidden className="font-heading text-xl leading-none">
        ?
      </span>
      <span className="sr-only">{t('label')}</span>
      {ai === 'off' && (
        <span className="absolute -top-2.5 right-0 border border-ink bg-paper px-1 text-xs leading-tight tracking-wide text-ink uppercase">
          {t('noAi')}
        </span>
      )}
    </button>
  )
}
