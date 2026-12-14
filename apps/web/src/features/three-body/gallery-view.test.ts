import { ORBITS } from '@gravitum/physics/orbits'
import { describe, expect, it } from 'vitest'

import { DEFAULT_GALLERY_VIEW, visibleOrbits } from '#/features/three-body/gallery-view.ts'

describe('visibleOrbits', () => {
  it('GIVEN the default view, WHEN listing, THEN all orbits appear from the oldest discovery', () => {
    const orbits = visibleOrbits(DEFAULT_GALLERY_VIEW)

    expect(orbits).toHaveLength(ORBITS.length)
    expect(orbits.map(orbit => orbit.discoveredIn)).toEqual(
      orbits.map(orbit => orbit.discoveredIn).toSorted((a, b) => a - b),
    )
  })

  it('GIVEN the unstable filter, WHEN listing, THEN only unstable orbits remain', () => {
    const expected = ORBITS.filter(orbit => orbit.stability === 'unstable').map(orbit => orbit.slug)
    const slugs = visibleOrbits({ filter: 'unstable', order: 'discovery' }).map(orbit => orbit.slug)

    expect(slugs).toEqual(expected)
  })

  it('GIVEN the period order, WHEN listing, THEN each period is at least the previous one', () => {
    const periods = visibleOrbits({ filter: 'all', order: 'period' }).map(orbit => orbit.period)

    expect(periods).toEqual(periods.toSorted((a, b) => a - b))
  })
})
