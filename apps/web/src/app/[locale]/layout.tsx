import { LOCALES } from '@gravitum/contracts/locale'
import { TooltipProvider } from '@gravitum/ui/components/tooltip'
import type { Metadata } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { EB_Garamond, Geist_Mono, IM_Fell_English } from 'next/font/google'
import { notFound } from 'next/navigation'

import { KonamiEgg } from '#/features/shell/konami-egg.tsx'
import { SiteHeader } from '#/features/shell/site-header.tsx'
import { TutorProvider } from '#/features/tutor/tutor-provider.tsx'
import { routing } from '#/i18n/routing.ts'

import '@gravitum/ui/globals.css'
import '#/app/web.css'

const garamond = EB_Garamond({ variable: '--font-garamond', subsets: ['latin'], style: ['normal', 'italic'] })

const fell = IM_Fell_English({
  variable: '--font-fell',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
})

const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export function generateStaticParams() {
  return LOCALES.map(locale => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metadata')

  return {
    title: { default: 'Gravitum', template: '%s · Gravitum' },
    description: t('site.description'),
  }
}

export default async function RootLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) notFound()

  return (
    <html lang={locale} className={`${garamond.variable} ${fell.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <TooltipProvider>
            <TutorProvider>
              <SiteHeader />
              {children}
              <KonamiEgg />
            </TutorProvider>
          </TooltipProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
