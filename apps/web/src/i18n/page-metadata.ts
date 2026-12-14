import { LOCALES } from '@gravitum/contracts/locale'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

type MetadataPage = 'home' | 'gravity' | 'orbits' | 'explorer' | 'bibliography'

export async function pageMetadata(page: MetadataPage, pathname: string): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('metadata'), getLocale()])
  const suffix = pathname === '/' ? '' : pathname

  return {
    title: page === 'home' ? { absolute: t('home.title') } : t(`${page}.title`),
    description: t(`${page}.description`),
    alternates: {
      canonical: `/${locale}${suffix}`,
      languages: Object.fromEntries(LOCALES.map(code => [code, `/${code}${suffix}`])),
    },
  }
}
