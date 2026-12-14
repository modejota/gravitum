import { createHmac, timingSafeEqual } from 'node:crypto'

import type { TutorMessage } from '@gravitum/contracts/tutor'

export type SealKey = { readonly id: string; readonly secret: string }

export type SealKeys = { readonly current: SealKey; readonly previous: readonly SealKey[] }

export type ConversationSeal = {
  sign(messages: readonly TutorMessage[]): string
  covers(messages: readonly TutorMessage[], seal: string | undefined): boolean
}

function mac(key: SealKey, messages: readonly TutorMessage[]) {
  return createHmac('sha256', key.secret).update(JSON.stringify(messages)).digest('base64url')
}

export function createConversationSeal({ current, previous }: SealKeys): ConversationSeal {
  const accepted = new Map<string, SealKey>([[current.id, current]])

  for (const key of previous) {
    if (accepted.has(key.id)) throw new Error(`Duplicate conversation seal key id: ${key.id}`)

    accepted.set(key.id, key)
  }

  return {
    sign: messages => `${current.id}.${mac(current, messages)}`,

    covers(messages, seal) {
      const sealed = messages.slice(0, messages.findLastIndex(message => message.role === 'assistant') + 1)

      if (sealed.length === 0) return true

      if (seal === undefined) return false

      const [keyId, received] = seal.split('.')
      const key = keyId === undefined ? undefined : accepted.get(keyId)

      if (!key || received === undefined) return false

      const expected = Buffer.from(mac(key, sealed))
      const actual = Buffer.from(received)

      return expected.length === actual.length && timingSafeEqual(expected, actual)
    },
  }
}
