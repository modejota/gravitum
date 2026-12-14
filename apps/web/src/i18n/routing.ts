import { DEFAULT_LOCALE, LOCALES } from '@gravitum/contracts/locale'
import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'always',
})
