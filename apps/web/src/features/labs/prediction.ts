import type { Locale } from '@gravitum/contracts/locale'
import type { LabId } from '@gravitum/contracts/tutor'

import type { Translator } from '#/i18n/translator.ts'

export type PredictionVoice = { readonly t: Translator<'labs'>; readonly locale: Locale }

type PredictionChoice = { readonly value: string; readonly label: string }

export type PredictionText = {
  readonly prompt: string
  readonly choices: readonly PredictionChoice[]
  readonly explanation: string
}

export type Prediction = {
  readonly key: string
  readonly correctValue: string
  readonly speak: (voice: PredictionVoice) => PredictionText
}

type Resolution = { readonly key: string; readonly correct: boolean | undefined }

export type PredictionLog = {
  readonly resolutions: Readonly<Partial<Record<LabId, Resolution>>>
  readonly asked: number
  readonly right: number
}

export function isRevealed(prediction: Prediction | undefined, resolution: Resolution | undefined) {
  return prediction === undefined || resolution?.key === prediction.key
}
