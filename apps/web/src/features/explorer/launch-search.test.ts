import type { Attempt } from '@gravitum/physics/explorer'
import { describe, expect, it, vi } from 'vitest'

import { LaunchSearch } from '#/features/explorer/launch-search.ts'
import type { LaunchReply, LaunchRequest } from '#/features/explorer/launch.worker.ts'
import type { WorkerFactory, WorkerHandlers } from '#/lib/worker-runner.ts'

function attemptFor(x: number, y: number): Attempt {
  return {
    velocity: { x, y },
    time: 6.3,
    distance: 0.01,
    closestApproach: 0.5,
    path: new Float32Array(0),
  }
}

function fakeWorkerPool() {
  const created: Array<{
    readonly posted: LaunchRequest[]
    readonly terminate: ReturnType<typeof vi.fn>
    readonly handlers: WorkerHandlers<LaunchReply>
  }> = []

  const spawn: WorkerFactory<LaunchRequest, LaunchReply> = handlers => {
    const posted: LaunchRequest[] = []
    const terminate = vi.fn<() => void>()

    created.push({ posted, terminate, handlers })

    return { post: message => posted.push(message), terminate }
  }

  return { spawn, created }
}

describe('LaunchSearch', () => {
  it('GIVEN a launch request, WHEN the worker replies, THEN the view settles to ready and ignores stale replies', () => {
    const { spawn, created } = fakeWorkerPool()
    const search = new LaunchSearch({ x: 0.3, y: 0.5 }, spawn)

    search.launch({ x: 0.3, y: 0.5 })
    search.launch({ x: 0.4, y: 0.6 })

    const worker = created[0]

    expect(worker?.posted.map(request => request.id)).toEqual([1, 2])

    worker?.handlers.onMessage({ kind: 'done', id: 1, attempt: attemptFor(0.3, 0.5) })
    expect(search.snapshot().phase).toBe('measuring')

    worker?.handlers.onMessage({ kind: 'done', id: 2, attempt: attemptFor(0.4, 0.6) })
    expect(search.snapshot().phase).toBe('ready')
    expect(search.snapshot().attempt?.velocity).toEqual({ x: 0.4, y: 0.6 })
  })

  it('GIVEN a worker that crashes mid-search, WHEN onError fires, THEN it disposes the worker, enters failed phase, and recovers on retry', () => {
    const { spawn, created } = fakeWorkerPool()
    const search = new LaunchSearch({ x: 0.3, y: 0.5 }, spawn)

    search.launch({ x: 0.3, y: 0.5 })
    created[0]?.handlers.onError(new Error('worker crashed'))

    expect(created[0]?.terminate).toHaveBeenCalledTimes(1)
    expect(search.snapshot().phase).toBe('failed')

    search.launch({ x: 0.35, y: 0.55 })
    expect(created).toHaveLength(2)
    expect(search.snapshot().phase).toBe('measuring')
  })
})
