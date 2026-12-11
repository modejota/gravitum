import type { OrbitSlug, Stability } from '@gravitum/physics/orbits'

export const ORBIT_NAMES: Record<OrbitSlug, string> = {
  lagrange: 'Lagrange',
  'figure-eight': 'Figura de ocho',
  'butterfly-i': 'Butterfly I',
  goggles: 'Goggles',
  'moth-i': 'Moth I',
  'yin-yang-i': 'Yin-Yang I',
}

export const ORBIT_INKS = ['#1c1915', '#9a2f1f', '#34506b'] as const

export const STABILITY_NAMES: Record<Stability, string> = {
  stable: 'Estable',
  unstable: 'Inestable',
}

const DECIMALS = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 4, maximumFractionDigits: 4 })

export function formatMeasure(value: number) {
  return DECIMALS.format(value)
}
