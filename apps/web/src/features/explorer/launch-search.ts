import type { Attempt, LaunchVelocity } from '@gravitum/physics/explorer'

import type { LaunchReply, LaunchRequest } from '#/features/explorer/launch.worker.ts'

export type LaunchPhase = 'measuring' | 'refining' | 'ready'

export type LaunchView = {
  readonly velocity: LaunchVelocity
  readonly attempt: Attempt | undefined
  readonly phase: LaunchPhase
}

export class LaunchSearch {
  readonly #listeners = new Set<() => void>()
  #view: LaunchView
  #worker: Worker | undefined
  #request = 0

  constructor(velocity: LaunchVelocity) {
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

    this.#ensureWorker().postMessage(request, { transfer: [] })
  }

  #ensureWorker() {
    if (this.#worker) return this.#worker

    const worker = new Worker(new URL('./launch.worker.ts', import.meta.url), { type: 'module' })

    worker.addEventListener('message', (event: MessageEvent<LaunchReply>) => this.#receive(event.data))
    this.#worker = worker

    return worker
  }

  #receive({ kind, id, attempt }: LaunchReply) {
    if (id !== this.#request) return

    this.#update({ velocity: attempt.velocity, attempt, phase: kind === 'done' ? 'ready' : 'refining' })
  }

  #update(change: Partial<LaunchView>) {
    this.#view = { ...this.#view, ...change }

    for (const listener of this.#listeners) listener()
  }
}
