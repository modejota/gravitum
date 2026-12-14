import type { Locale } from '@gravitum/contracts/locale'

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'

const NUMBER_LOCALES = { es: 'es-ES', en: 'en-GB' } as const satisfies Record<Locale, string>

export function formatQuantity(value: number, significantDigits: number, locale: Locale) {
  if (value === 0) return '0'

  const numberLocale = NUMBER_LOCALES[locale]
  const exponent = Math.floor(Math.log10(Math.abs(value)))

  if (exponent >= -2 && exponent < 5) {
    return value.toLocaleString(numberLocale, { maximumSignificantDigits: significantDigits })
  }

  const mantissa = (value / 10 ** exponent).toLocaleString(numberLocale, {
    maximumSignificantDigits: significantDigits,
  })

  const power = String(exponent).replaceAll(/[-\d]/g, char =>
    char === '-' ? '⁻' : (SUPERSCRIPT_DIGITS[Number(char)] ?? char),
  )

  return `${mantissa} × 10${power}`
}
