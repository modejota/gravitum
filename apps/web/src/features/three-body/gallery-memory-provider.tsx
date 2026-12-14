'use client'

import type { OrbitSlug } from '@gravitum/physics/orbits'
import { useMemo, useState, type ReactNode } from 'react'

import { GalleryMemoryContext, type ReturnPoint } from '#/features/three-body/gallery-memory.ts'
import { DEFAULT_GALLERY_VIEW } from '#/features/three-body/gallery-view.ts'

export function GalleryMemoryProvider({ children }: { children: ReactNode }) {
  const [view, changeView] = useState(DEFAULT_GALLERY_VIEW)
  const [returnPoint, setReturnPoint] = useState<ReturnPoint | null>(null)

  const memory = useMemo(
    () => ({
      view,
      returnPoint,
      changeView,
      leaveFor: (slug: OrbitSlug) => setReturnPoint({ slug, scrollY: window.scrollY }),
    }),
    [view, returnPoint],
  )

  return <GalleryMemoryContext value={memory}>{children}</GalleryMemoryContext>
}
