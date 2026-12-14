import type { SetLabInput } from '@gravitum/contracts/tutor'

import type { Prediction, PredictionVoice } from '#/features/labs/prediction.ts'
import { LABS, PREDICTORS } from '#/features/labs/registry.ts'

export type QuizPrediction = {
  readonly question: string
  readonly choices: readonly string[]
  readonly correctIndex: number
  readonly explanation: string
}

function labPrediction(lab: SetLabInput): Prediction | undefined {
  if (lab.labId === 'mutual-pull')
    return PREDICTORS[lab.labId](LABS[lab.labId].reduce(LABS[lab.labId].initial, { type: 'set', params: lab.params }))

  if (lab.labId === 'force-lab')
    return PREDICTORS[lab.labId](LABS[lab.labId].reduce(LABS[lab.labId].initial, { type: 'set', params: lab.params }))

  if (lab.labId === 'cannon-lab')
    return PREDICTORS[lab.labId](LABS[lab.labId].reduce(LABS[lab.labId].initial, { type: 'set', params: lab.params }))

  return PREDICTORS[lab.labId](
    LABS[lab.labId].reduce(LABS[lab.labId].initial, { type: 'set', params: { ...lab.params } }),
  )
}

export function predictionFor(lab: SetLabInput, voice: PredictionVoice): QuizPrediction | undefined {
  const prediction = labPrediction(lab)

  if (!prediction) return undefined

  const { prompt, choices, explanation } = prediction.speak(voice)

  return {
    question: prompt,
    choices: choices.map(choice => choice.label),
    correctIndex: choices.findIndex(choice => choice.value === prediction.correctValue),
    explanation,
  }
}
