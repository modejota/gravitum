import { useTranslations } from 'next-intl'

import { SiteSettings } from '#/features/shell/site-settings.tsx'
import { SkipLink } from '#/features/shell/skip-link.tsx'
import { Link } from '#/i18n/navigation.ts'

const LINK_CLASS = 'py-1 underline-offset-4 hover:text-rubric hover:underline'

export function SiteHeader() {
  const t = useTranslations('shell')

  return (
    <>
      <SkipLink />
      <header className="mx-auto w-full max-w-330 px-5 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b-[3px] border-double border-ink/60 pt-5 pb-3">
          <Link href="/" className="font-heading text-2xl tracking-[0.18em] uppercase">
            Gravitum
          </Link>
          <div className="flex items-baseline gap-x-6">
            <nav aria-label={t('nav.label')}>
              <ul className="flex flex-wrap gap-x-6 gap-y-1 text-lg italic">
                <li>
                  <Link href="/gravity" className={LINK_CLASS}>
                    {t('nav.gravity')}
                  </Link>
                </li>
                <li>
                  <Link href="/orbits" className={LINK_CLASS}>
                    {t('nav.orbits')}
                  </Link>
                </li>
                <li>
                  <Link href="/bibliography" className={LINK_CLASS}>
                    {t('nav.bibliography')}
                  </Link>
                </li>
              </ul>
            </nav>
            <SiteSettings />
          </div>
        </div>
      </header>
    </>
  )
}
