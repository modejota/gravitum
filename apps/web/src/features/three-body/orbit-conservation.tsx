'use client'

import { useTranslations } from 'next-intl'

import { ConservedQuantities } from '#/features/three-body/conserved-quantities.tsx'
import { EnergyExchange } from '#/features/three-body/energy-exchange.tsx'
import { useOrbitPlayback } from '#/features/three-body/orbit-playback.ts'
import { PageSection } from '#/features/three-body/page-section.tsx'

export function OrbitConservation() {
  const t = useTranslations('threeBody.detail')
  const { orbit, trace, time } = useOrbitPlayback()

  return (
    <PageSection id="conserved-title" title={t('conservedTitle')}>
      <div className="grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-2">
        <EnergyExchange orbit={orbit} trace={trace} time={time} />
        <ConservedQuantities orbit={orbit} trace={trace} time={time} />
      </div>
    </PageSection>
  )
}
