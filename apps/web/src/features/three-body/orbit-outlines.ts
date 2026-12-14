import { orbitBySlug, type OrbitSlug } from '@gravitum/physics/orbits'

import { orbitOutline, type OrbitOutline } from '#/features/three-body/orbit-outline.ts'

export const OUTLINES: Record<OrbitSlug, OrbitOutline> = {
  lagrange: orbitOutline(orbitBySlug('lagrange')),
  'figure-eight': orbitOutline(orbitBySlug('figure-eight')),
  'butterfly-i': orbitOutline(orbitBySlug('butterfly-i')),
  goggles: orbitOutline(orbitBySlug('goggles')),
  'moth-i': orbitOutline(orbitBySlug('moth-i')),
  'yin-yang-i': orbitOutline(orbitBySlug('yin-yang-i')),
}
