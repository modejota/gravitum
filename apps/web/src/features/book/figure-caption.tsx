import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

type FigureCaptionProps = { number: number; children: ReactNode }

export function FigureCaption({ number, children }: FigureCaptionProps) {
  const t = useTranslations('book')

  return (
    <figcaption className="text-base">
      <span className="font-heading text-rubric">{t('figure', { number })}.</span>{' '}
      <span className="italic">{children}</span>
    </figcaption>
  )
}
