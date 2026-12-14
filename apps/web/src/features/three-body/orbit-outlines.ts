import { orbitBySlug, type OrbitSlug } from '@gravitum/physics/orbits'

import { orbitOutline, type OrbitOutline } from '#/features/three-body/orbit-outline.ts'

export const OUTLINES: Record<OrbitSlug, OrbitOutline> = {
  lagrange: outlineOf('lagrange'),
  'figure-eight': outlineOf('figure-eight'),
  'butterfly-i': outlineOf('butterfly-i'),
  goggles: outlineOf('goggles'),
  'moth-i': outlineOf('moth-i'),
  'yin-yang-i': outlineOf('yin-yang-i'),
}

function outlineOf(slug: OrbitSlug) {
  return orbitOutline(orbitBySlug(slug))
}
