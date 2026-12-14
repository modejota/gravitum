import type { Locale } from '@gravitum/contracts/locale'

import type { AppMessages } from '#/i18n/messages.ts'

declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale
    Messages: AppMessages
  }
}
