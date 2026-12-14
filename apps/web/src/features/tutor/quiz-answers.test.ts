import type { QuizItem } from '@gravitum/contracts/tutor'
import { describe, expect, it } from 'vitest'

import { conceptsOf, isCorrect, parseAnswer } from '#/features/tutor/quiz-answers.ts'

describe('quiz answers', () => {
  it('GIVEN a ratio item, WHEN the learner answers mass over distance squared, THEN it is graded correct', () => {
    const item = {
      type: 'ratio',
      prompt: '¿Por cuánto se multiplica la fuerza?',
      massFactor: 2,
      distanceFactor: 2,
    } as const

    expect(isCorrect(item, 0.5)).toBe(true)
    expect(isCorrect(item, 1)).toBe(false)
  })

  it('GIVEN a numeric item, WHEN the answer is within five percent of the law, THEN it is graded correct', () => {
    const item = { type: 'numeric', prompt: '¿Fuerza?', firstMass: 60, secondMass: 70, distance: 1 } as const

    expect(isCorrect(item, 2.8e-7)).toBe(true)
    expect(isCorrect(item, 3.5e-7)).toBe(false)
  })

  it.each([
    ['0,25', 0.25],
    ['2,8 × 10-7', 2.8e-7],
    ['2.8e-7', 2.8e-7],
  ] as const)('GIVEN the Spanish answer "%s", WHEN parsed, THEN a comma is the decimal point', (text, value) => {
    expect(parseAnswer(text, 'es')).toBeCloseTo(value)
  })

  it.each([
    ['0.25', 0.25],
    ['1,000', 1000],
    ['2.8 × 10-7', 2.8e-7],
    ['1,000.5', 1000.5],
  ] as const)('GIVEN the English answer "%s", WHEN parsed, THEN a comma groups thousands', (text, value) => {
    expect(parseAnswer(text, 'en')).toBeCloseTo(value)
  })

  it.each(['es', 'en'] as const)(
    'GIVEN words instead of a number in %s, WHEN parsed, THEN there is no value',
    locale => {
      expect(parseAnswer('a lot', locale)).toBeUndefined()
    },
  )

  it('GIVEN a prediction about a lab, WHEN the learner answers, THEN the result counts for that lab concept', () => {
    const item: QuizItem = {
      type: 'predict',
      prompt: '¿Qué hará la bala?',
      lab: { labId: 'cannon-lab', params: { speed: 8 } },
    }

    expect(conceptsOf(item)).toEqual(['orbit'])
  })

  it('GIVEN a numeric force question, WHEN scoring it, THEN it counts for both mass and the inverse square', () => {
    const item: QuizItem = { type: 'numeric', prompt: '¿Fuerza?', firstMass: 60, secondMass: 70, distance: 1 }

    expect(conceptsOf(item)).toEqual(['mass', 'inverse-square'])
  })

  it.each([
    [{ massFactor: 2, distanceFactor: 1 }, ['mass']],
    [{ massFactor: 1, distanceFactor: 3 }, ['inverse-square']],
    [{ massFactor: 2, distanceFactor: 3 }, ['mass', 'inverse-square']],
  ] as const)('GIVEN the ratio factors %o, WHEN scoring it, THEN it counts for %o', (factors, concepts) => {
    expect(conceptsOf({ type: 'ratio', prompt: '¿Cuánto?', ...factors })).toEqual(concepts)
  })

  it('GIVEN a concept choice, WHEN scoring it, THEN it counts for its own concept', () => {
    const item: QuizItem = {
      type: 'concept_choice',
      prompt: '¿Qué es?',
      concept: 'chaos',
      choices: ['a', 'b'],
      correctIndex: 0,
    }

    expect(conceptsOf(item)).toEqual(['chaos'])
  })
})
