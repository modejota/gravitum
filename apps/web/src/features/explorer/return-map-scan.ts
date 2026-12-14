import { RETURN_MAP } from '@gravitum/physics/explorer'

import type { RowReply, RowRequest } from '#/features/explorer/map.worker.ts'
import { browserWorker, type WorkerChannel, type WorkerFactory } from '#/lib/worker-runner.ts'

const MAX_WORKERS = 4

export type ReturnMapView = {
  readonly distances: Float32Array
  readonly scanned: number
  readonly failed: boolean
}

export type ReturnMapOptions = {
  readonly spawn?: WorkerFactory<RowRequest, RowReply>
  readonly workers?: number
}

const defaultMapWorker = browserWorker<RowRequest, RowReply>(
  () => new Worker(new URL('./map.worker.ts', import.meta.url), { type: 'module' }),
)

function emptyDistances() {
  return new Float32Array(RETURN_MAP.cells ** 2).fill(Number.NaN)
}

export class ReturnMapScan {
  readonly #listeners = new Set<() => void>()
  readonly #workers = new Set<WorkerChannel<RowRequest>>()
  readonly #spawn: WorkerFactory<RowRequest, RowReply>
  readonly #poolSize: number | undefined
  #view: ReturnMapView = { distances: emptyDistances(), scanned: 0, failed: false }
  #nextRow = 0

  constructor(options: ReturnMapOptions = {}) {
    this.#spawn = options.spawn ?? defaultMapWorker
    this.#poolSize = options.workers
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  snapshot = () => this.#view

  start() {
    if (this.#workers.size > 0 || this.#view.scanned >= RETURN_MAP.cells) return

    const size = this.#poolSize ?? Math.min(MAX_WORKERS, navigator.hardwareConcurrency || 1)

    for (let index = 0; index < size; index++) {
      let handle: WorkerChannel<RowRequest> | undefined

      const worker = this.#spawn({
        onMessage: reply => this.#receive(worker, reply),
        onError: () => this.#failWorker(handle ?? worker),
      })

      handle = worker
      this.#workers.add(worker)
      this.#assign(worker)
    }
  }

  dispose() {
    for (const worker of this.#workers) worker.terminate()

    this.#workers.clear()
    this.#nextRow = 0
    this.#view = { distances: emptyDistances(), scanned: 0, failed: false }
  }

  #assign(worker: WorkerChannel<RowRequest>) {
    if (this.#nextRow >= RETURN_MAP.cells) return

    const request: RowRequest = { row: this.#nextRow }

    this.#nextRow += 1
    worker.post(request)
  }

  #receive(worker: WorkerChannel<RowRequest>, { row, distances }: RowReply) {
    if (!this.#workers.has(worker)) return

    const next = new Float32Array(this.#view.distances)

    next.set(distances, row * RETURN_MAP.cells)
    this.#view = { distances: next, scanned: this.#view.scanned + 1, failed: false }

    this.#notify()
    this.#assign(worker)
  }

  #failWorker(worker: WorkerChannel<RowRequest>) {
    worker.terminate()
    this.#workers.delete(worker)

    if (this.#workers.size === 0 && this.#view.scanned < RETURN_MAP.cells) {
      this.#view = { ...this.#view, failed: true }
      this.#notify()
    }
  }

  #notify() {
    for (const listener of this.#listeners) listener()
  }
}
