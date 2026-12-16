import { styleText } from 'node:util'

import { env } from '@gravitum/env/api'

import { createConfiguredModel } from '#/model.ts'

const EVAL_TIMEOUT_MS = 120_000

export function createEvalContext() {
  const model = createConfiguredModel({
    baseUrl: env.AI_BASE_URL,
    apiKey: env.AI_API_KEY,
    model: env.AI_MODEL,
    scopeModel: env.AI_SCOPE_MODEL,
  })

  if (!model) throw new Error('Configure AI_BASE_URL or AI_API_KEY in .env to run the evals')

  return { model, signal: AbortSignal.timeout(EVAL_TIMEOUT_MS) }
}

export function formatEvalStatus(passed: boolean) {
  return styleText(passed ? 'green' : 'red', passed ? 'PASS' : 'FAIL')
}
