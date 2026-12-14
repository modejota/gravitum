import { describe, expect, it } from 'vitest'

import { CATALOG } from '#/i18n/messages.ts'

type MessageTree = { readonly [key: string]: string | MessageTree }

function isText(value: string | MessageTree): value is string {
  return typeof value === 'string'
}

function leaves(tree: MessageTree, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]): [string, string][] =>
    isText(value) ? [[`${prefix}${key}`, value]] : leaves(value, `${prefix}${key}.`),
  )
}

describe('message catalog', () => {
  it.each(Object.entries(CATALOG))(
    'GIVEN the %s namespace, WHEN comparing locales, THEN English and Spanish define the same keys and none is empty',
    async (_name, loaders) => {
      const [englishModule, spanishModule] = await Promise.all([loaders.en(), loaders.es()])
      const english = leaves(englishModule.default)
      const spanish = leaves(spanishModule.default)

      expect(spanish.map(([key]) => key)).toEqual(english.map(([key]) => key))
      expect([...english, ...spanish].filter(([, text]) => text.trim() === '')).toEqual([])
    },
  )
})
