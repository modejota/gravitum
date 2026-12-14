import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

type StatementProps = { term: string; children: ReactNode }

export function Definition({ term, children }: StatementProps) {
  return (
    <div className="plate-mark max-w-3xl px-6 py-5 sm:px-8">
      <DefinitionStatement term={term}>{children}</DefinitionStatement>
    </div>
  )
}

export function DefinitionPanel({ children }: { children: ReactNode }) {
  return (
    <div className="plate-mark flex flex-col gap-5 px-6 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
      {children}
    </div>
  )
}

export function DefinitionStatement({ term, children }: StatementProps) {
  const t = useTranslations('book')

  return (
    <p className="max-w-[62ch] text-xl leading-relaxed">
      <span className="font-heading text-rubric">{t('definition')}</span>{' '}
      <dfn className="font-semibold not-italic">{term}</dfn> {children}
    </p>
  )
}

export function DefinitionFormula({ children }: { children: ReactNode }) {
  return (
    <div className="border-t border-border pt-4 lg:shrink-0 lg:border-t-0 lg:border-l lg:px-10 lg:pt-0">{children}</div>
  )
}
