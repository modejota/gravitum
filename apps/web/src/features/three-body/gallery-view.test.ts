import { describe, expect, it } from 'vitest'

import { DEFAULT_GALLERY_VIEW, visibleOrbits } from '#/features/three-body/gallery-view.ts'

describe('visibleOrbits', () => {
  it('GIVEN the default view, WHEN listing, THEN all six orbits appear from the oldest discovery', () => {
    const slugs = visibleOrbits(DEFAULT_GALLERY_VIEW).map(orbit => orbit.slug)

    expect(slugs).toHaveLength(6)
    expect(slugs.slice(0, 2)).toEqual(['lagrange', 'figure-eight'])
  })

  it('GIVEN the unstable filter, WHEN listing, THEN only Lagrange and Goggles remain', () => {
    const slugs = visibleOrbits({ filter: 'unstable', order: 'discovery' }).map(orbit => orbit.slug)

    expect(slugs).toEqual(['lagrange', 'goggles'])
  })

  it('GIVEN the period order, WHEN listing, THEN each period is at least the previous one', () => {
    const periods = visibleOrbits({ filter: 'all', order: 'period' }).map(orbit => orbit.period)

    expect(periods).toEqual(periods.toSorted((a, b) => a - b))
  })
})
