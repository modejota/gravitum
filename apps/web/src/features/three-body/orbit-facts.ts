import type { OrbitSlug } from '@gravitum/physics/orbits'

import type { SourceId } from '#/features/bibliography/sources.ts'
import type { AppMessages } from '#/i18n/messages.ts'

type OrbitFacts = {
  readonly discovery: keyof AppMessages['orbits']['discoveries']
  readonly discoverySources: readonly SourceId[]
  readonly initialConditionsFrom: SourceId
  readonly conceptSources?: readonly SourceId[]
}

const NUMERICAL_SEARCH_SOURCES: readonly SourceId[] = ['suvakov-dmitrasinovic-2013', 'li-liao-2017']

export const ORBIT_FACTS: Record<OrbitSlug, OrbitFacts> = {
  lagrange: {
    discovery: 'lagrange',
    discoverySources: ['lagrange-1772', 'nasa-lagrange-points'],
    initialConditionsFrom: 'lagrange-1772',
    conceptSources: ['kepler-harmonices-mundi'],
  },
  'figure-eight': {
    discovery: 'figure-eight',
    discoverySources: ['moore-1993', 'chenciner-montgomery-2000'],
    initialConditionsFrom: 'suvakov-dmitrasinovic-2013',
  },
  'butterfly-i': {
    discovery: 'numericalSearch',
    discoverySources: NUMERICAL_SEARCH_SOURCES,
    initialConditionsFrom: 'suvakov-dmitrasinovic-2013',
  },
  goggles: {
    discovery: 'numericalSearch',
    discoverySources: NUMERICAL_SEARCH_SOURCES,
    initialConditionsFrom: 'suvakov-dmitrasinovic-2013',
  },
  'moth-i': {
    discovery: 'numericalSearch',
    discoverySources: NUMERICAL_SEARCH_SOURCES,
    initialConditionsFrom: 'suvakov-dmitrasinovic-2013',
  },
  'yin-yang-i': {
    discovery: 'numericalSearch',
    discoverySources: NUMERICAL_SEARCH_SOURCES,
    initialConditionsFrom: 'suvakov-dmitrasinovic-2013',
  },
}

export const WATCH_ITEMS = ['first', 'second', 'third'] as const

export const ORBIT_INKS = ['#1c1915', '#9a2f1f', '#34506b'] as const

export const INK_STYLES = ORBIT_INKS.map(ink => ({ color: ink }))

export const MEASURE_FORMAT = { minimumFractionDigits: 4, maximumFractionDigits: 4 } as const

export function orbitSources({ discoverySources, initialConditionsFrom, conceptSources }: OrbitFacts) {
  return [...new Set([...discoverySources, initialConditionsFrom, ...(conceptSources ?? [])])]
}
