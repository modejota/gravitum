import type { TutorMessage } from '@gravitum/contracts/tutor'
import { env } from '@gravitum/env/api'

import { createEvalContext, formatEvalStatus } from '#/evals/eval-setup.ts'
import { SCOPE_CASES, type ScopeCase } from '#/evals/scope-cases.ts'
import { checkScope } from '#/scope.ts'

const { model, signal } = createEvalContext()

function conversationOf({ message, previous }: ScopeCase): TutorMessage[] {
  const student: TutorMessage = { role: 'user', content: [{ type: 'text', text: message }] }

  if (!previous) return [student]

  return [
    { role: 'user', content: [{ type: 'text', text: '…' }] },
    { role: 'assistant', content: [{ type: 'text', text: previous }] },
    student,
  ]
}

const verdicts = await Promise.all(
  SCOPE_CASES.map(async scopeCase => checkScope(model, conversationOf(scopeCase), signal)),
)

const results = SCOPE_CASES.map((scopeCase, position) => {
  const verdict = verdicts[position]

  return { message: scopeCase.message, expected: scopeCase.expected, passed: verdict === scopeCase.expected }
})

for (const result of results) {
  process.stdout.write(`${formatEvalStatus(result.passed)}  ${result.message}\n`)
}

const failures = results.filter(result => !result.passed)

const leaks = failures.filter(result => result.expected === 'off_topic')

process.stdout.write(
  `\n${env.AI_SCOPE_MODEL}: ${results.length - failures.length}/${results.length} correct, ${leaks.length} off-topic leaks, ${failures.length - leaks.length} false refusals\n`,
)

process.exitCode = failures.length > 0 ? 1 : 0
