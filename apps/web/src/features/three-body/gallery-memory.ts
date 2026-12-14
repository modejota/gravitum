import type { OrbitSlug } from '@gravitum/physics/orbits'
import { createContext, use } from 'react'

import type { GalleryView } from '#/features/three-body/gallery-view.ts'

export type ReturnPoint = { readonly slug: OrbitSlug; readonly scrollY: number }

export type GalleryMemory = {
  readonly view: GalleryView
  readonly returnPoint: ReturnPoint | null
  readonly changeView: (view: GalleryView) => void
  readonly leaveFor: (slug: OrbitSlug) => void
}

export const GalleryMemoryContext = createContext<GalleryMemory | null>(null)

export function useGalleryMemory() {
  const memory = use(GalleryMemoryContext)

  if (!memory) throw new Error('useGalleryMemory needs a GalleryMemoryProvider')

  return memory
}
