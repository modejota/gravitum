import { LOCALES, type Locale } from '@gravitum/contracts/locale'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { APP_ROUTES } from '#/i18n/routes.ts'

type MetadataPage = keyof typeof APP_ROUTES

export function pageAlternates(pathname: string, locale: Locale): NonNullable<Metadata['alternates']> {
  const suffix = pathname === '/' ? '' : pathname

  return {
    canonical: `/${locale}${suffix}`,
    languages: Object.fromEntries(LOCALES.map(code => [code, `/${code}${suffix}`])),
  }
}

export async function pageMetadata(page: MetadataPage): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('metadata'), getLocale()])

  return {
    title: page === 'home' ? { absolute: t('home.title') } : t(`${page}.title`),
    description: t(`${page}.description`),
    alternates: pageAlternates(APP_ROUTES[page], locale),
  }
}
