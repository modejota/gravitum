import { LocaleSchema } from '@gravitum/contracts/locale'
import { useLocale } from 'next-intl'

export function useAppLocale() {
  return LocaleSchema.parse(useLocale())
}
