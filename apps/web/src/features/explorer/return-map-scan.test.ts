import { RETURN_MAP } from '@gravitum/physics/explorer'
import { describe, expect, it, vi } from 'vitest'

import type { RowReply, RowRequest } from '#/features/explorer/map.worker.ts'
import { ReturnMapScan } from '#/features/explorer/return-map-scan.ts'
import type { WorkerFactory, WorkerHandlers } from '#/lib/worker-runner.ts'

function fakeWorkerPool() {
  const workers: Array<{
    readonly posted: RowRequest[]
    readonly terminate: ReturnType<typeof vi.fn>
    readonly handlers: WorkerHandlers<RowReply>
  }> = []

  const spawn: WorkerFactory<RowRequest, RowReply> = handlers => {
    const posted: RowRequest[] = []
    const terminate = vi.fn<() => void>()

    workers.push({ posted, terminate, handlers })

    return { post: message => posted.push(message), terminate }
  }

  return { spawn, workers }
}

describe('ReturnMapScan', () => {
  it('GIVEN out-of-order row replies, WHEN row 1 arrives before row 0, THEN row 0 stays NaN and row 1 is stored cleanly', () => {
    const { spawn, workers } = fakeWorkerPool()
    const scan = new ReturnMapScan({ spawn, workers: 2 })

    scan.start()
    scan.start()

    expect(workers).toHaveLength(2)
    expect(workers[0]?.posted).toEqual([{ row: 0 }])
    expect(workers[1]?.posted).toEqual([{ row: 1 }])

    const rowOne = new Float32Array(RETURN_MAP.cells).fill(0.42)

    workers[1]?.handlers.onMessage({ row: 1, distances: rowOne })

    const view = scan.snapshot()

    expect(view.scanned).toBe(1)
    expect(Number.isNaN(view.distances[0])).toBe(true)
    expect(view.distances[RETURN_MAP.cells]).toBeCloseTo(0.42)
  })

  it('GIVEN all workers crash before the scan finishes, WHEN onError fires, THEN failed becomes true and workers are terminated', () => {
    const { spawn, workers } = fakeWorkerPool()
    const scan = new ReturnMapScan({ spawn, workers: 2 })

    scan.start()
    workers[0]?.handlers.onError(new Error('boom'))
    expect(scan.snapshot().failed).toBe(false)

    workers[1]?.handlers.onError(new Error('boom'))
    expect(scan.snapshot().failed).toBe(true)
    expect(workers[0]?.terminate).toHaveBeenCalledTimes(1)
    expect(workers[1]?.terminate).toHaveBeenCalledTimes(1)
  })
})
