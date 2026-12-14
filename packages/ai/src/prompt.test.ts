import { CONCEPT_IDS } from '@gravitum/contracts/tutor'
import { describe, expect, it } from 'vitest'

import { classifierSystemPrompt, contextBlock, systemBlocks } from '#/prompt.ts'

const PROFILE = { mastery: {}, misconceptions: {} }

describe('context block', () => {
  it.each([
    [{ page: 'home' }, 'la portada'],
    [{ page: 'orbit', slug: 'figure-eight' }, 'la página de la órbita figure-eight'],
    [{ page: 'three-body' }, 'el libro II'],
    [{ page: 'bibliography' }, 'la bibliografía'],
  ] as const)(
    'GIVEN the page %o, WHEN building the context, THEN it opens by naming where the student is',
    (context, place) => {
      expect(contextBlock(context, PROFILE).text).toMatch(new RegExp(`^Ahora mismo el alumno está en ${place}`))
    },
  )
})

describe('reply language', () => {
  it.each([
    ['es', 'responde siempre en español'],
    ['en', 'responde siempre en inglés'],
  ] as const)(
    'GIVEN the locale %s, WHEN building the tutor prompt, THEN it fixes the reply language',
    (locale, rule) => {
      const [instructions] = systemBlocks({ page: 'home' }, PROFILE, locale)

      expect(instructions?.text).toContain(rule)
    },
  )

  it.each([
    ['es', 'en español'],
    ['en', 'en inglés'],
  ] as const)(
    'GIVEN the locale %s, WHEN building the classifier prompt, THEN the comment language follows it',
    (locale, language) => {
      expect(classifierSystemPrompt(locale)).toContain(`comentario ${language}`)
    },
  )

  it('GIVEN all curriculum concepts, WHEN building the tutor prompt, THEN every concept id is listed', () => {
    const [instructions] = systemBlocks({ page: 'home' }, PROFILE, 'es')

    for (const id of CONCEPT_IDS) {
      expect(instructions?.text).toContain(id)
    }
  })
})
