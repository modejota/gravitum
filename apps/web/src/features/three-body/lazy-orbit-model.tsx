'use client'

import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'

import { StageFallback } from '#/features/shell/stage-fallback.tsx'

const OrbitModel = dynamic(
  async () => import('#/features/three-body/orbit-model.tsx').then(module => module.OrbitModel),
  { ssr: false },
)

export function LazyOrbitModel(props: ComponentProps<typeof OrbitModel>) {
  return (
    <StageFallback>
      <OrbitModel {...props} />
    </StageFallback>
  )
}
