'use client'

import dynamic from 'next/dynamic'

import { StageFallback } from '#/features/shell/stage-fallback.tsx'

const SolarSystemModel = dynamic(
  async () => import('#/features/gravity/solar-system-model.tsx').then(module => module.SolarSystemModel),
  { ssr: false },
)

export function LazySolarSystemModel() {
  return (
    <StageFallback>
      <SolarSystemModel />
    </StageFallback>
  )
}
