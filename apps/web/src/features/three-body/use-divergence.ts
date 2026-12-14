import type { Divergence, OrbitSlug } from '@gravitum/physics/orbits'
import { useEffect, useState } from 'react'

import type { DivergenceReply, DivergenceRequest } from '#/features/three-body/divergence.worker.ts'

type Keyed<Value> = { readonly key: string; readonly value: Value }

export function useDivergence(slug: OrbitSlug, nudge: number, periods: number) {
  const [divergence, setDivergence] = useState<Keyed<Divergence>>()
  const key = `${slug}:${nudge}:${periods}`

  useEffect(() => {
    const worker = new Worker(new URL('./divergence.worker.ts', import.meta.url), { type: 'module' })
    const request: DivergenceRequest = { slug, nudge, periods }

    const receive = ({ data }: MessageEvent<DivergenceReply>) => setDivergence({ key, value: data })

    worker.addEventListener('message', receive)
    worker.postMessage(request, { transfer: [] })

    return () => {
      worker.removeEventListener('message', receive)
      worker.terminate()
    }
  }, [key, slug, nudge, periods])

  return { divergence: divergence?.value, settled: divergence?.key === key }
}
