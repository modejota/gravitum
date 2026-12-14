import type { Attempt, LaunchVelocity } from '@gravitum/physics/explorer'

import type { LaunchReply, LaunchRequest } from '#/features/explorer/launch.worker.ts'
import { browserWorker, type WorkerChannel, type WorkerFactory } from '#/lib/worker-runner.ts'

export type LaunchPhase = 'measuring' | 'refining' | 'ready' | 'failed'

export type LaunchView = {
  readonly velocity: LaunchVelocity
  readonly attempt: Attempt | undefined
  readonly phase: LaunchPhase
}

const defaultLaunchWorker = browserWorker<LaunchRequest, LaunchReply>(
  () => new Worker(new URL('./launch.worker.ts', import.meta.url), { type: 'module' }),
)

export class LaunchSearch {
  readonly #listeners = new Set<() => void>()
  readonly #spawn: WorkerFactory<LaunchRequest, LaunchReply>
  #view: LaunchView
  #worker: WorkerChannel<LaunchRequest> | undefined
  #request = 0

  constructor(velocity: LaunchVelocity, spawn: WorkerFactory<LaunchRequest, LaunchReply> = defaultLaunchWorker) {
    this.#spawn = spawn
    this.#view = { velocity, attempt: undefined, phase: 'measuring' }
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  snapshot = () => this.#view

  launch(velocity: LaunchVelocity) {
    if (this.#view.phase === 'refining') this.dispose()

    this.#update({ velocity, phase: 'measuring' })
    this.#post('try', velocity)
  }

  refine() {
    this.#update({ phase: 'refining' })
    this.#post('refine', this.#view.velocity)
  }

  dispose() {
    this.#worker?.terminate()
    this.#worker = undefined
  }

  #post(kind: LaunchRequest['kind'], velocity: LaunchVelocity) {
    this.#request += 1

    const request: LaunchRequest = { kind, id: this.#request, velocity }

    this.#ensureWorker().post(request)
  }

  #ensureWorker() {
    if (this.#worker) return this.#worker

    const worker = this.#spawn({
      onMessage: reply => this.#receive(reply),
      onError: () => this.#fail(),
    })

    this.#worker = worker

    return worker
  }

  #receive({ kind, id, attempt }: LaunchReply) {
    if (id !== this.#request) return

    this.#update({ velocity: attempt.velocity, attempt, phase: kind === 'done' ? 'ready' : 'refining' })
  }

  #fail() {
    this.dispose()
    this.#update({ phase: 'failed' })
  }

  #update(change: Partial<LaunchView>) {
    this.#view = { ...this.#view, ...change }

    for (const listener of this.#listeners) listener()
  }
}
