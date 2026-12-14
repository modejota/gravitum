import { G } from '@gravitum/physics/gravitation'
import { useTranslations } from 'next-intl'

import { Formula } from '#/features/book/formula.tsx'
import { Fraction } from '#/features/book/fraction.tsx'
import { Term } from '#/features/book/term.tsx'
import { BOOK_TAGS } from '#/features/gravity/rich-tags.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { formatQuantity } from '#/lib/format.ts'

export function LawFormula() {
  const t = useTranslations('gravity.law')

  return (
    <Formula reading={t('reading')}>
      F = G{' '}
      <Fraction
        numerator={
          <>
            <Term tone="first">m₁</Term> <Term tone="second">m₂</Term>
          </>
        }
        denominator="d²"
      />
    </Formula>
  )
}

export function ConstantNote() {
  const t = useTranslations('gravity.law')
  const locale = useAppLocale()

  return <p>{t.rich('constant', { ...BOOK_TAGS, value: formatQuantity(G, 4, locale) })}</p>
}
