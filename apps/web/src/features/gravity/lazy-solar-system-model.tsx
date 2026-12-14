'use client'

import dynamic from 'next/dynamic'

export const LazySolarSystemModel = dynamic(
  async () => import('#/features/gravity/solar-system-model.tsx').then(module => module.SolarSystemModel),
  { ssr: false },
)
