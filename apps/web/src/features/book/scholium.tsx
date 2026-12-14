import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { AskTutorButton } from '#/features/tutor/ask-tutor-button.tsx'

type ScholiumProps = { title: string; children: ReactNode }

export function Scholium({ title, children }: ScholiumProps) {
  const t = useTranslations('book')

  return (
    <aside
      aria-label={t('scholiumLabel', { title })}
      className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-y border-border py-5"
    >
      <p className="max-w-[62ch] text-lg leading-relaxed italic">
        <span className="font-heading text-rubric not-italic">{t('scholiumHeading', { title })}</span> {children}
      </p>
      <div>
        <AskTutorButton question={t('explainScholium', { title })}>{t('askAboutThis')}</AskTutorButton>
      </div>
    </aside>
  )
}
