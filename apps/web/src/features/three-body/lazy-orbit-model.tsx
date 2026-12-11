'use client'

import dynamic from 'next/dynamic'

export const LazyOrbitModel = dynamic(
  async () => import('#/features/three-body/orbit-model.tsx').then(module => module.OrbitModel),
  { ssr: false },
)
