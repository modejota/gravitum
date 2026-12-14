import { describe, expect, it } from 'vitest'

import { classifyExplanation, ClassificationFailedError } from '#/classify.ts'
import { fakeModel, stopStep, textStep, toolStep, toolUse } from '#/fake-model.ts'

const signal = new AbortController().signal

const request = {
  concept: 'mass',
  question: '¿Cae antes una bola de bolos o una pluma en el vacío?',
  explanation: 'La bola, porque pesa más.',
  locale: 'es',
} as const

const valid = { label: 'heavier-falls-faster', feedback: 'En el vacío caen igual.' }

describe('classifyExplanation', () => {
  it('GIVEN a valid tool call, WHEN classifying, THEN the validated classification is returned', async () => {
    const { port } = fakeModel([toolStep(toolUse('k', 'classify_explanation', valid))])

    const result = await classifyExplanation(port, request, signal)

    expect(result).toEqual(valid)
  })

  it('GIVEN an invalid label then a valid one, WHEN classifying, THEN it retries once with the validation error', async () => {
    const { port, requests } = fakeModel([
      toolStep(toolUse('k', 'classify_explanation', { label: 'inventada', feedback: 'x' })),
      toolStep(toolUse('k2', 'classify_explanation', valid)),
    ])

    const result = await classifyExplanation(port, request, signal)

    expect(result).toEqual(valid)
    expect(requests[1]?.messages.at(-1)).toMatchObject({ content: [{ tool_use_id: 'k', is_error: true }] })
  })

  it('GIVEN a reply without the tool and no recovery, WHEN classifying, THEN it fails after two attempts', async () => {
    const { port, requests } = fakeModel([textStep('No sé'), textStep('Sigo sin saber')])

    await expect(classifyExplanation(port, request, signal)).rejects.toBeInstanceOf(ClassificationFailedError)
    expect(requests).toHaveLength(2)
  })

  it('GIVEN an empty reply then a valid one, WHEN classifying, THEN the retry reminds the model to call the tool', async () => {
    const { port, requests } = fakeModel([stopStep('end_turn'), toolStep(toolUse('k', 'classify_explanation', valid))])

    const result = await classifyExplanation(port, request, signal)

    expect(result).toEqual(valid)
    expect(requests[1]?.messages.at(-1)).toMatchObject({
      role: 'user',
      content: [{ type: 'text', text: expect.stringContaining('classify_explanation') }],
    })
  })
})
