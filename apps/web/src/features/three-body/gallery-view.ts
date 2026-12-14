import { ORBITS, type Orbit } from '@gravitum/physics/orbits'

export const STABILITY_FILTERS = ['all', 'stable', 'unstable'] as const

export const GALLERY_ORDERS = ['discovery', 'period'] as const

export type StabilityFilter = (typeof STABILITY_FILTERS)[number]

export type GalleryOrder = (typeof GALLERY_ORDERS)[number]

export type GalleryView = { readonly filter: StabilityFilter; readonly order: GalleryOrder }

export const DEFAULT_GALLERY_VIEW: GalleryView = { filter: 'all', order: 'discovery' }

export function visibleOrbits(view: GalleryView): readonly Orbit[] {
  return ORBITS.filter(orbit => view.filter === 'all' || orbit.stability === view.filter).toSorted((a, b) =>
    view.order === 'period' ? a.period - b.period : a.discoveredIn - b.discoveredIn || a.period - b.period,
  )
}
