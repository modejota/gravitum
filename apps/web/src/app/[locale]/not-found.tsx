import { useTranslations } from 'next-intl'

import { ActionLink } from '#/features/book/action-link.tsx'
import { MainContent } from '#/features/shell/main-content.tsx'
import { Link } from '#/i18n/navigation.ts'

export default function NotFound() {
  const t = useTranslations('shell.notFound')

  return (
    <MainContent className="mx-auto flex w-full max-w-330 flex-1 flex-col items-start justify-center gap-6 px-5 py-24 sm:px-8">
      <h1 className="font-heading text-4xl md:text-5xl">{t('title')}</h1>
      <p className="max-w-[56ch] text-xl leading-relaxed">{t('body')}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ActionLink href="/">{t('home')}</ActionLink>
        <Link href="/orbits" className="text-lg italic underline underline-offset-4 hover:text-rubric">
          {t('orbits')}
        </Link>
      </div>
    </MainContent>
  )
}
