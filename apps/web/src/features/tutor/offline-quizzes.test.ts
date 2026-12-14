import { QuizItemSchema, type PageContext } from '@gravitum/contracts/tutor'
import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'

import { OFFLINE_QUIZ_KEYS, offlineQuizItems, offlineQuizKeyFor } from '#/features/tutor/offline-quizzes.ts'
import { predictionFor } from '#/features/tutor/predictions.ts'
import { isCorrect, expectedAnswer, conceptsOf } from '#/features/tutor/quiz-answers.ts'
import labs from '#messages/en/labs.json'
import quizzes from '#messages/en/quizzes.json'

const t = createTranslator({ locale: 'en', messages: { quizzes }, namespace: 'quizzes' })

const voice = { t: createTranslator({ locale: 'en', messages: { labs }, namespace: 'labs' }), locale: 'en' } as const

const EXERCISES = OFFLINE_QUIZ_KEYS.flatMap(key => (offlineQuizItems(key, t) ?? []).map(item => ({ key, item })))

describe('offline quizzes', () => {
  it('GIVEN the Book I chapters with a quiz button, WHEN looking them up, THEN each has two or three exercises', () => {
    for (const key of ['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5']) {
      const count = offlineQuizItems(key, t)?.length ?? 0

      expect(count).toBeGreaterThanOrEqual(2)
      expect(count).toBeLessThanOrEqual(3)
    }
  })

  it.each(EXERCISES)(
    'GIVEN the exercise "$item.prompt" of $key, WHEN validating it, THEN it is a gradable quiz item',
    ({ item }) => {
      expect(QuizItemSchema.safeParse(item).success).toBe(true)
      expect(item.type).not.toBe('explain')
      expect(conceptsOf(item).length).toBeGreaterThan(0)
    },
  )

  it('GIVEN the multiple choice exercises, WHEN reading their key, THEN it points at one of the choices', () => {
    const keys = EXERCISES.flatMap(({ item }) =>
      item.type === 'concept_choice' ? [item.choices[item.correctIndex]] : [],
    )

    expect(keys.length).toBeGreaterThan(0)
    expect(keys.every(choice => choice !== undefined)).toBe(true)
  })

  it('GIVEN the predictions, WHEN computing them, THEN each offers a correct choice among several', () => {
    const predictions = EXERCISES.flatMap(({ item }) =>
      item.type === 'predict' ? [predictionFor(item.lab, voice)] : [],
    )

    expect(predictions.length).toBeGreaterThan(0)
    expect(predictions.every(prediction => prediction?.choices[prediction.correctIndex] !== undefined)).toBe(true)
  })

  it('GIVEN the numeric exercises, WHEN grading the exact answer, THEN it is correct', () => {
    const graded = EXERCISES.flatMap(({ item }) =>
      item.type === 'ratio' || item.type === 'numeric' ? [isCorrect(item, expectedAnswer(item))] : [],
    )

    expect(graded.length).toBeGreaterThan(0)
    expect(graded.every(Boolean)).toBe(true)
  })

  it.each<[PageContext, string | undefined]>([
    [{ page: 'gravity', visibleChapterId: 'chapter-3', labs: [] }, 'chapter-3'],
    [{ page: 'three-body' }, 'three-body'],
    [{ page: 'orbit', slug: 'figure-eight' }, 'three-body'],
    [{ page: 'home' }, undefined],
  ])('GIVEN the page %o, WHEN choosing its quiz, THEN it is %s', (context, key) => {
    expect(offlineQuizKeyFor(context)).toBe(key)
  })
})
