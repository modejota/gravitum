import { LOCALES } from '@gravitum/contracts/locale'

const LOCALE_PREFIX = new RegExp(`^/(?:${LOCALES.join('|')})(?=/|$)`)

export function pathnameWithoutLocale(pathname: string) {
  return pathname.replace(LOCALE_PREFIX, '') || '/'
}
