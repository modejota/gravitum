import type { ChapterId, ClientToolCall, PageContext } from '@gravitum/contracts/tutor'
import type { OrbitSlug } from '@gravitum/physics/orbits'

import type { AppMessages } from '#/i18n/messages.ts'
import { APP_ROUTES } from '#/i18n/routes.ts'
import type { Translator } from '#/i18n/translator.ts'

type Suggestion = keyof AppMessages['tutor']['suggestions']

export function actionLabel(
  call: Exclude<ClientToolCall, { name: 'present_quiz' }>,
  t: Translator<'tutor'>,
  orbits: Translator<'orbits'>,
  chapters: Translator<'chapters'>,
) {
  if (call.name === 'go_to_chapter') return t('actions.goToChapter', { title: chapters(call.input.chapterId) })

  if (call.name === 'highlight') return t('actions.highlight')

  if (call.name === 'set_lab') return t('actions.setLab', { lab: t(`labs.${call.input.labId}`) })

  if (call.name === 'run_experiment') return t('actions.runExperiment', { lab: t(`labs.${call.input.labId}`) })

  return t('actions.openOrbit', { name: orbits(`${call.input.slug}.name`) })
}

const GENERAL_SUGGESTIONS: readonly Suggestion[] = ['generalLearn', 'generalFall', 'generalThreeBody']

const CHAPTER_SUGGESTIONS: Record<ChapterId, readonly Suggestion[]> = {
  'chapter-1': ['chapter1Earth', 'chapter1Bigger', 'practice'],
  'chapter-2': ['chapter2Distance', 'chapter2Mass', 'practice'],
  'chapter-3': ['chapter3MassWeight', 'chapter3Feather', 'practice'],
  'chapter-4': ['chapter4Moon', 'chapter4Cannon', 'practice'],
  'chapter-5': ['chapter5Neptune', 'chapter5Kepler', 'practice'],
  energy: ['energyNegative', 'energyEscape', 'practice'],
  history: ['historyNewton', 'historyKepler', 'practice'],
  limits: ['limitsWhere', 'limitsEinstein', 'practice'],
}

const THREE_BODY_SUGGESTIONS: readonly Suggestion[] = ['threeBodyHard', 'threeBodyPeriodic', 'threeBodyFirst']

const EXPLORER_SUGGESTIONS: readonly Suggestion[] = ['explorerSearch', 'explorerError', 'explorerRare']

function orbitSuggestions(slug: OrbitSlug, t: Translator<'tutor'>, orbits: Translator<'orbits'>) {
  return [
    t('suggestions.orbitSpecial', { name: orbits(`${slug}.name`) }),
    t('suggestions.orbitNudge'),
    t('suggestions.practice'),
  ]
}

function suggestionKeys(pathname: string, context: PageContext) {
  if (context.page === 'gravity') return CHAPTER_SUGGESTIONS[context.visibleChapterId]

  if (context.page === 'three-body') {
    return pathname === APP_ROUTES.explorer ? EXPLORER_SUGGESTIONS : THREE_BODY_SUGGESTIONS
  }

  return GENERAL_SUGGESTIONS
}

export function suggestionsFor(
  pathname: string,
  context: PageContext,
  t: Translator<'tutor'>,
  orbits: Translator<'orbits'>,
): readonly string[] {
  if (context.page === 'orbit') return orbitSuggestions(context.slug, t, orbits)

  return suggestionKeys(pathname, context).map(key => t(`suggestions.${key}`))
}
