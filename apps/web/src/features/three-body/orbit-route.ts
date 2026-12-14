import { ORBIT_SLUGS, orbitBySlug } from '@gravitum/physics/orbits'
import { notFound } from 'next/navigation'
import { z } from 'zod'

const OrbitSlugSchema = z.enum(ORBIT_SLUGS)

export function orbitFromSlug(slug: string) {
  const parsed = OrbitSlugSchema.safeParse(slug)

  if (!parsed.success) notFound()

  return orbitBySlug(parsed.data)
}
