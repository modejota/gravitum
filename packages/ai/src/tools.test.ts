import { describe, expect, it } from 'vitest'

import {
  CLASSIFICATION_TOOL,
  CLIENT_TOOL_DEFINITIONS,
  fromModelInput,
  isClientTool,
  isServerTool,
  runServerTool,
  SERVER_TOOL_DEFINITIONS,
  toModelInput,
} from '#/tools.ts'

describe('runServerTool', () => {
  it('GIVEN valid masses and distance, WHEN the force is computed, THEN the measured newtons come back as JSON', () => {
    const { content, isError } = runServerTool('compute_force', {
      firstMass: 5.972e24,
      secondMass: 70,
      distance: 6.371e6,
    })

    expect(isError).toBe(false)
    expect(JSON.parse(content)).toEqual({ forceNewtons: expect.closeTo(687.4, 0) })
  })

  it.each([
    ['a non-positive distance', { firstMass: 1, secondMass: 1, distance: 0 }],
    ['a missing mass', { secondMass: 1, distance: 1 }],
    ['text instead of numbers', { firstMass: 'mucha', secondMass: 1, distance: 1 }],
    ['no input at all', undefined],
  ])('GIVEN %s, WHEN the force is computed, THEN it is an error result naming the problem', (_scenario, input) => {
    const { content, isError } = runServerTool('compute_force', input)

    expect(isError).toBe(true)
    expect(content).not.toHaveLength(0)
  })
})

describe('tool kinds', () => {
  it('GIVEN tool names, WHEN classified, THEN client and server tools are told apart', () => {
    expect(isClientTool('set_lab')).toBe(true)
    expect(isClientTool('compute_force')).toBe(false)
    expect(isServerTool('compute_force')).toBe(true)
    expect(isServerTool('set_lab')).toBe(false)
    expect(isClientTool('launch_rocket') || isServerTool('launch_rocket')).toBe(false)
  })

  it('GIVEN the tool definitions, WHEN listed, THEN each is a named object schema with no union at the top, as Anthropic requires', () => {
    for (const tool of [...CLIENT_TOOL_DEFINITIONS, ...SERVER_TOOL_DEFINITIONS, CLASSIFICATION_TOOL]) {
      expect(tool.name).toMatch(/^[a-z_]+$/)
      expect(tool.input_schema.type).toBe('object')
      expect(Object.keys(tool.input_schema)).not.toEqual(
        expect.arrayContaining([expect.stringMatching(/^(anyOf|oneOf|allOf)$/)]),
      )
    }
  })
})

describe('tools whose input is a union', () => {
  const change = { labId: 'cannon-lab', params: { speed: 7 } }

  it('GIVEN set_lab, whose input is one shape per lab, WHEN offered to the model, THEN the union travels inside an object', () => {
    const setLab = CLIENT_TOOL_DEFINITIONS.find(tool => tool.name === 'set_lab')

    expect(setLab?.input_schema.required).toEqual(['input'])
  })

  it('GIVEN a set_lab call from the model, WHEN it is unwrapped and wrapped again, THEN the lab change survives the round trip', () => {
    expect(fromModelInput('set_lab', toModelInput('set_lab', change))).toEqual(change)
  })

  it('GIVEN a set_lab call that skips the wrapper, WHEN it is unwrapped, THEN nothing valid comes out', () => {
    expect(fromModelInput('set_lab', change)).toBeUndefined()
  })

  it('GIVEN a tool with an object input, WHEN its input crosses the boundary, THEN it is left as it is', () => {
    const input = { chapterId: 'history' }

    expect(toModelInput('go_to_chapter', input)).toBe(input)
    expect(fromModelInput('go_to_chapter', input)).toBe(input)
  })
})
