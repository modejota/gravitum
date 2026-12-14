import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'

import { CIRCULAR_KMS } from '#/features/labs/cannon-lab.ts'
import type { PredictionVoice } from '#/features/labs/prediction.ts'
import { predictionFor } from '#/features/tutor/predictions.ts'
import labs from '#messages/en/labs.json'

const voice: PredictionVoice = {
  t: createTranslator({ locale: 'en', messages: { labs }, namespace: 'labs' }),
  locale: 'en',
}

function answerOf(lab: Parameters<typeof predictionFor>[0]) {
  const prediction = predictionFor(lab, voice)

  return prediction?.choices[prediction.correctIndex]
}

describe('quiz predictions', () => {
  it('GIVEN a heavier body A, WHEN predicting the longer acceleration arrow, THEN it is the light one', () => {
    expect(answerOf({ labId: 'mutual-pull', params: { ratio: 7 } })).toBe('A’s')
  })

  it.each([
    [{ distanceFactor: 2 }, '× 0.25'],
    [{ firstFactor: 2 }, '× 2'],
  ] as const)('GIVEN the force lab changed by %o, WHEN predicting the force, THEN it is "%s"', (params, answer) => {
    expect(answerOf({ labId: 'force-lab', params })).toBe(answer)
  })

  it('GIVEN the force lab at its initial setup, WHEN predicting, THEN there is nothing to predict', () => {
    expect(predictionFor({ labId: 'force-lab', params: {} }, voice)).toBeUndefined()
  })

  it.each([
    [4, 'It hits the ground'],
    [CIRCULAR_KMS, 'It circles the Earth and passes the mountain again'],
    [11, 'It leaves for good'],
  ] as const)('GIVEN a cannon speed of %d km/s, WHEN predicting the shot, THEN it "%s"', (speed, answer) => {
    expect(answerOf({ labId: 'cannon-lab', params: { speed } })).toBe(answer)
  })

  it('GIVEN a trip to Mars, WHEN predicting the weight, THEN it is less', () => {
    expect(answerOf({ labId: 'weight-elsewhere', params: { mass: 90 } })).toBe('Less')
  })
})
