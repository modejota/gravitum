import { z } from 'zod'

export const LOCALES = ['en', 'es'] as const

export const DEFAULT_LOCALE = 'en'

export const LocaleSchema = z.enum(LOCALES)

export type Locale = z.infer<typeof LocaleSchema>
