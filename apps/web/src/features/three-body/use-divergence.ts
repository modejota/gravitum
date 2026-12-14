import type { Divergence, OrbitSlug } from '@gravitum/physics/orbits'
import { useEffect, useState } from 'react'

import type { DivergenceReply, DivergenceRequest } from '#/features/three-body/divergence.worker.ts'
import { browserWorker, type WorkerFactory } from '#/lib/worker-runner.ts'

type Keyed =
  | { readonly key: string; readonly kind: 'ready'; readonly value: Divergence }
  | { readonly key: string; readonly kind: 'failed' }

const defaultDivergenceWorker = browserWorker<DivergenceRequest, DivergenceReply>(
  () => new Worker(new URL('./divergence.worker.ts', import.meta.url), { type: 'module' }),
)

export function useDivergence(
  slug: OrbitSlug,
  nudge: number,
  periods: number,
  spawn: WorkerFactory<DivergenceRequest, DivergenceReply> = defaultDivergenceWorker,
) {
  const [state, setState] = useState<Keyed>()
  const key = `${slug}:${nudge}:${periods}`

  useEffect(() => {
    const worker = spawn({
      onMessage: data => setState({ key, kind: 'ready', value: data }),
      onError: () => setState({ key, kind: 'failed' }),
    })

    worker.post({ slug, nudge, periods })

    return () => worker.terminate()
  }, [key, slug, nudge, periods, spawn])

  return {
    divergence: state?.kind === 'ready' ? state.value : undefined,
    settled: state?.key === key,
    failed: state?.key === key && state.kind === 'failed',
  }
}
