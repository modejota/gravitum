import type { SetLabInput } from '@gravitum/contracts/tutor'

import type { PredictionVoice } from '#/features/labs/prediction.ts'
import { predictLabInput } from '#/features/labs/registry.ts'

type QuizPrediction = {
  readonly question: string
  readonly choices: readonly string[]
  readonly correctIndex: number
  readonly explanation: string
}

export function predictionFor(lab: SetLabInput, voice: PredictionVoice): QuizPrediction | undefined {
  const prediction = predictLabInput(lab)

  if (!prediction) return undefined

  const { prompt, choices, explanation } = prediction.speak(voice)

  return {
    question: prompt,
    choices: choices.map(choice => choice.label),
    correctIndex: choices.findIndex(choice => choice.value === prediction.correctValue),
    explanation,
  }
}
