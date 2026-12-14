import type { Locale } from '@gravitum/contracts/locale'

export const CATALOG = {
  shell: {
    en: () => import('#messages/en/shell.json'),
    es: () => import('#messages/es/shell.json'),
  },
  metadata: {
    en: () => import('#messages/en/metadata.json'),
    es: () => import('#messages/es/metadata.json'),
  },
  home: {
    en: () => import('#messages/en/home.json'),
    es: () => import('#messages/es/home.json'),
  },
  bibliography: {
    en: () => import('#messages/en/bibliography.json'),
    es: () => import('#messages/es/bibliography.json'),
  },
  book: {
    en: () => import('#messages/en/book.json'),
    es: () => import('#messages/es/book.json'),
  },
  tutor: {
    en: () => import('#messages/en/tutor.json'),
    es: () => import('#messages/es/tutor.json'),
  },
  quizzes: {
    en: () => import('#messages/en/quizzes.json'),
    es: () => import('#messages/es/quizzes.json'),
  },
  orbits: {
    en: () => import('#messages/en/orbits.json'),
    es: () => import('#messages/es/orbits.json'),
  },
  threeBody: {
    en: () => import('#messages/en/threeBody.json'),
    es: () => import('#messages/es/threeBody.json'),
  },
  explorer: {
    en: () => import('#messages/en/explorer.json'),
    es: () => import('#messages/es/explorer.json'),
  },
  errors: {
    en: () => import('#messages/en/errors.json'),
    es: () => import('#messages/es/errors.json'),
  },
  chapters: {
    en: () => import('#messages/en/chapters.json'),
    es: () => import('#messages/es/chapters.json'),
  },
  bodies: {
    en: () => import('#messages/en/bodies.json'),
    es: () => import('#messages/es/bodies.json'),
  },
  labs: {
    en: () => import('#messages/en/labs.json'),
    es: () => import('#messages/es/labs.json'),
  },
  gravity: {
    en: () => import('#messages/en/gravity.json'),
    es: () => import('#messages/es/gravity.json'),
  },
} as const

type Catalog = typeof CATALOG

export type AppMessages = { [Name in keyof Catalog]: Awaited<ReturnType<Catalog[Name]['en']>>['default'] }

export async function loadMessages(locale: Locale) {
  const namespaces = await Promise.all(Object.values(CATALOG).map(async loaders => (await loaders[locale]()).default))

  return Object.fromEntries(Object.keys(CATALOG).map((name, index) => [name, namespaces[index]]))
}
