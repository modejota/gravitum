import type { Locale } from '@gravitum/contracts/locale'
import type { ConceptId, LabId, QuizItem } from '@gravitum/contracts/tutor'
import { gravitationalForce } from '@gravitum/physics/gravitation'

export type NumericItem = Extract<QuizItem, { type: 'ratio' | 'numeric' }>

const TOLERANCE = { ratio: 0.02, numeric: 0.05 } as const

const LAB_CONCEPTS: Record<LabId, ConceptId> = {
  'mutual-pull': 'mutual-attraction',
  'force-lab': 'inverse-square',
  'weight-elsewhere': 'mass',
  'cannon-lab': 'orbit',
}

export function expectedAnswer(item: NumericItem) {
  if (item.type === 'ratio') return item.massFactor / item.distanceFactor ** 2

  return gravitationalForce(item.firstMass, item.secondMass, item.distance)
}

const TO_DECIMAL_POINT: Record<Locale, (text: string) => string> = {
  en: text => text.replaceAll(',', ''),
  es: text => text.replace(',', '.'),
}

export function parseAnswer(text: string, locale: Locale) {
  const normalized = TO_DECIMAL_POINT[locale](text.trim().replaceAll(/\s/g, '')).replace(/[x×·]10\^?/i, 'e')

  const value = Number(normalized)

  return normalized && Number.isFinite(value) ? value : undefined
}

export function isCorrect(item: NumericItem, answer: number) {
  const expected = expectedAnswer(item)

  return Math.abs(answer - expected) <= Math.abs(expected) * TOLERANCE[item.type]
}

function ratioConcepts(item: Extract<QuizItem, { type: 'ratio' }>): readonly ConceptId[] {
  if (item.distanceFactor === 1) return ['mass']

  if (item.massFactor === 1) return ['inverse-square']

  return ['mass', 'inverse-square']
}

export function conceptsOf(item: QuizItem): readonly ConceptId[] {
  if (item.type === 'ratio') return ratioConcepts(item)

  if (item.type === 'numeric') return ['mass', 'inverse-square']

  if (item.type === 'predict') return [LAB_CONCEPTS[item.lab.labId]]

  return [item.concept]
}
