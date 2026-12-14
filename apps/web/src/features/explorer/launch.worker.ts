import { refineLaunch, tryLaunch, type Attempt, type LaunchVelocity } from '@gravitum/physics/explorer'

export type LaunchRequest = { readonly kind: 'try' | 'refine'; readonly id: number; readonly velocity: LaunchVelocity }

export type LaunchReply = { readonly kind: 'progress' | 'done'; readonly id: number; readonly attempt: Attempt }

function reply(kind: LaunchReply['kind'], id: number, attempt: Attempt) {
  const message: LaunchReply = { kind, id, attempt }

  globalThis.postMessage(message, { transfer: [attempt.path.buffer] })
}

globalThis.addEventListener('message', (event: MessageEvent<LaunchRequest>) => {
  const { kind, id, velocity } = event.data

  if (kind === 'try') {
    reply('done', id, tryLaunch(velocity))

    return
  }

  const search = refineLaunch(velocity)
  let step = search.next()

  while (!step.done) {
    reply('progress', id, step.value)
    step = search.next()
  }

  reply('done', id, step.value)
})
