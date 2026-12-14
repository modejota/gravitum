import type { LearnerProfile } from '@gravitum/contracts/tutor'
import { describe, expect, it } from 'vitest'

import { nextStep, type NextStep } from '#/adaptation.ts'

const cases: readonly { scenario: string; profile: LearnerProfile; expected: NextStep }[] = [
  {
    scenario: 'a new learner',
    profile: { mastery: {}, misconceptions: {} },
    expected: { action: 'advance', concept: 'mutual-attraction' },
  },
  {
    scenario: 'the first concepts mastered and the next one unattempted',
    profile: { mastery: { 'mutual-attraction': 0.75, mass: 1 }, misconceptions: {} },
    expected: { action: 'advance', concept: 'inverse-square' },
  },
  {
    scenario: 'a concept answered mostly wrong',
    profile: { mastery: { 'mutual-attraction': 0.75, mass: 0.15 }, misconceptions: {} },
    expected: { action: 'review', concept: 'mass' },
  },
  {
    scenario: 'a high mastery that still carries a misconception',
    profile: { mastery: { 'mutual-attraction': 0.75, mass: 1 }, misconceptions: { mass: ['mass-weight-confusion'] } },
    expected: { action: 'review', concept: 'mass' },
  },
  {
    scenario: 'a misconception on an earlier concept and a weak later one',
    profile: {
      mastery: { 'mutual-attraction': 0.5, mass: 0 },
      misconceptions: { 'mutual-attraction': ['one-way-attraction'] },
    },
    expected: { action: 'review', concept: 'mutual-attraction' },
  },
  {
    scenario: 'a concept between review and mastery',
    profile: { mastery: { 'mutual-attraction': 0.5 }, misconceptions: {} },
    expected: { action: 'deepen', concept: 'mutual-attraction' },
  },
  {
    scenario: 'Book I mastered and no three-body concept attempted',
    profile: {
      mastery: { 'mutual-attraction': 1, mass: 0.75, 'inverse-square': 1, orbit: 0.9, kepler: 0.8, energy: 0.8 },
      misconceptions: {},
    },
    expected: { action: 'advance', concept: 'two-body' },
  },
  {
    scenario: 'superposition mastered and chaos answered wrong',
    profile: {
      mastery: {
        'mutual-attraction': 1,
        mass: 1,
        'inverse-square': 1,
        orbit: 1,
        kepler: 1,
        energy: 1,
        'two-body': 1,
        superposition: 0.8,
        conservation: 1,
        chaos: 0.1,
      },
      misconceptions: {},
    },
    expected: { action: 'review', concept: 'chaos' },
  },
  {
    scenario: 'every concept mastered',
    profile: {
      mastery: {
        'mutual-attraction': 1,
        mass: 0.75,
        'inverse-square': 1,
        orbit: 0.9,
        kepler: 0.8,
        energy: 1,
        'two-body': 1,
        superposition: 1,
        conservation: 1,
        chaos: 0.9,
        stability: 1,
        'periodic-orbit': 1,
      },
      misconceptions: {},
    },
    expected: { action: 'deepen', concept: 'mass' },
  },
]

describe('nextStep', () => {
  it.each(cases)('GIVEN $scenario, WHEN choosing the next step, THEN it is $expected', ({ profile, expected }) => {
    expect(nextStep(profile)).toEqual(expected)
  })
})
