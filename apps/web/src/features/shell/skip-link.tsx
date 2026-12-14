import { useTranslations } from 'next-intl'

import { MAIN_CONTENT_ID } from '#/features/shell/main-content-id.ts'

export function SkipLink() {
  const t = useTranslations('shell')

  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-lg focus:text-paper"
    >
      {t('skipToContent')}
    </a>
  )
}
