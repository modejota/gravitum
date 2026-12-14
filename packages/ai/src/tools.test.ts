import { describe, expect, it } from 'vitest'

import { CLIENT_TOOL_DEFINITIONS, isClientTool, isServerTool, runServerTool, SERVER_TOOL_DEFINITIONS } from '#/tools.ts'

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

  it('GIVEN the tool definitions, WHEN listed, THEN each is a named object schema for the provider', () => {
    for (const tool of [...CLIENT_TOOL_DEFINITIONS, ...SERVER_TOOL_DEFINITIONS]) {
      expect(tool.name).toMatch(/^[a-z_]+$/)
      expect(tool.input_schema.type).toBe('object')
    }
  })
})
