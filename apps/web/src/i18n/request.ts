import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { locale as requestedLocale } from 'next/root-params'

import { loadMessages } from '#/i18n/messages.ts'
import { routing } from '#/i18n/routing.ts'

export default getRequestConfig(async () => {
  const requested = await requestedLocale()
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  return { locale, messages: await loadMessages(locale) }
})
