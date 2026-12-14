import { scoutRow } from '@gravitum/physics/explorer'

export type RowRequest = { readonly row: number }

export type RowReply = { readonly row: number; readonly distances: Float32Array }

globalThis.addEventListener('message', (event: MessageEvent<RowRequest>) => {
  const { row } = event.data
  const reply: RowReply = { row, distances: scoutRow(row) }

  globalThis.postMessage(reply, { transfer: [reply.distances.buffer] })
})
