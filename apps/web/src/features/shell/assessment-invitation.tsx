'use client'

import { useTranslations } from 'next-intl'

import { MAIN_CONTENT_ID } from '#/features/shell/main-content-id.ts'
import { setPredictionsEnabled, usePredictionsEnabled } from '#/features/shell/predictions-preference.ts'
import { ArrowIcon } from '#/lib/arrow-icon.tsx'

const BUTTON_CLASS =
  'group inline-flex min-h-12 items-center gap-3 self-start px-6 text-lg transition-colors duration-200'

function backToStart(enabled: boolean) {
  setPredictionsEnabled(enabled)
  document.getElementById(MAIN_CONTENT_ID)?.focus({ preventScroll: true })
  window.scrollTo({ top: 0 })
}

export function AssessmentInvitation() {
  const t = useTranslations('shell.assessment')
  const assessing = usePredictionsEnabled()

  return (
    <section aria-labelledby="assessment-title" className="border-t border-border">
      <div className="mx-auto flex max-w-330 flex-col gap-6 px-5 py-14 sm:px-8 lg:py-16">
        <h2 id="assessment-title" className="font-heading text-4xl text-balance md:text-5xl">
          {assessing ? t('activeTitle') : t('title')}
        </h2>
        <p aria-live="polite" className="text-xl leading-relaxed">
          {assessing ? t('activeBody') : t('body')}
        </p>
        {assessing ? (
          <button
            type="button"
            onClick={() => backToStart(false)}
            className={`${BUTTON_CLASS} border border-ink text-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper`}
          >
            {t('exit')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => backToStart(true)}
            className={`${BUTTON_CLASS} bg-ink text-paper hover:bg-rubric focus-visible:bg-rubric`}
          >
            {t('enter')}
            <ArrowIcon className="size-5 transition-transform duration-300 ease-out-expo group-hover:translate-x-1" />
          </button>
        )}
      </div>
    </section>
  )
}
