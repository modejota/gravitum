import { RETURN_MAP } from '@gravitum/physics/explorer'

import type { RowReply, RowRequest } from '#/features/explorer/map.worker.ts'

const MAX_WORKERS = 4

export type ReturnMapView = {
  readonly distances: Float32Array
  readonly scanned: number
}

export class ReturnMapScan {
  readonly #listeners = new Set<() => void>()
  readonly #workers: Worker[] = []
  #view: ReturnMapView = { distances: new Float32Array(RETURN_MAP.cells ** 2), scanned: 0 }
  #nextRow = 0

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  snapshot = () => this.#view

  start() {
    const size = Math.min(MAX_WORKERS, navigator.hardwareConcurrency || 1)

    for (let index = 0; index < size; index++) {
      const worker = new Worker(new URL('./map.worker.ts', import.meta.url), { type: 'module' })

      worker.addEventListener('message', (event: MessageEvent<RowReply>) => this.#receive(worker, event.data))
      this.#workers.push(worker)
      this.#assign(worker)
    }
  }

  dispose() {
    for (const worker of this.#workers) worker.terminate()

    this.#workers.length = 0
    this.#nextRow = 0
    this.#view = { distances: new Float32Array(RETURN_MAP.cells ** 2), scanned: 0 }
  }

  #assign(worker: Worker) {
    if (this.#nextRow >= RETURN_MAP.cells) return

    const request: RowRequest = { row: this.#nextRow }

    this.#nextRow += 1
    worker.postMessage(request, { transfer: [] })
  }

  #receive(worker: Worker, { row, distances }: RowReply) {
    const next = new Float32Array(this.#view.distances)

    next.set(distances, row * RETURN_MAP.cells)
    this.#view = { distances: next, scanned: this.#view.scanned + 1 }

    for (const listener of this.#listeners) listener()

    this.#assign(worker)
  }
}
