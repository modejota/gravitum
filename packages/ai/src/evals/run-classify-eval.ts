import { styleText } from 'node:util'

import { env } from '@gravitum/env/api'

import { classifyExplanation } from '#/classify.ts'
import { CLASSIFY_CASES } from '#/evals/classify-cases.ts'
import { createModelClient, createModelPort, isModelConfigured } from '#/model.ts'

const aiConfig = {
  baseUrl: env.AI_BASE_URL,
  apiKey: env.AI_API_KEY,
  model: env.AI_MODEL,
  scopeModel: env.AI_SCOPE_MODEL,
}

if (!isModelConfigured(aiConfig)) throw new Error('Configure AI_BASE_URL or AI_API_KEY in .env to run the evals')

const EVAL_TIMEOUT_MS = 120_000

const model = createModelPort(createModelClient(aiConfig), aiConfig)

const signal = AbortSignal.timeout(EVAL_TIMEOUT_MS)

const results = await Promise.all(
  CLASSIFY_CASES.map(async ({ expected, ...request }) => {
    const { label } = await classifyExplanation(model, { ...request, locale: 'es' }, signal).catch(() => ({
      label: 'failed',
    }))

    return { explanation: request.explanation, expected, label, passed: label === expected }
  }),
)

for (const result of results) {
  const detail = result.passed ? '' : ` (expected ${result.expected}, got ${result.label})`

  process.stdout.write(
    `${styleText(result.passed ? 'green' : 'red', result.passed ? 'PASS' : 'FAIL')}  ${result.explanation}${detail}\n`,
  )
}

const failures = results.filter(result => !result.passed)

const missedMisconceptions = failures.filter(result => result.expected !== 'correct' && result.expected !== 'unclear')

const falseAlarms = failures.filter(result => result.expected === 'correct' && result.label !== 'unclear')

process.stdout.write(
  `\n${env.AI_MODEL}: ${results.length - failures.length}/${results.length} correct, ${missedMisconceptions.length} misconceptions missed, ${falseAlarms.length} correct answers flagged as wrong\n`,
)

process.exitCode = failures.length > 0 ? 1 : 0
