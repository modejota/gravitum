import { divergenceAfterNudge, orbitBySlug, type OrbitSlug } from '@gravitum/physics/orbits'

export type DivergenceRequest = { readonly slug: OrbitSlug; readonly nudge: number; readonly periods: number }

globalThis.addEventListener('message', (event: MessageEvent<DivergenceRequest>) => {
  const { slug, nudge, periods } = event.data
  const divergence = divergenceAfterNudge(orbitBySlug(slug), nudge, periods)

  globalThis.postMessage(divergence, {
    transfer: [divergence.reference.buffer, divergence.nudged.buffer, divergence.separation.buffer],
  })
})
