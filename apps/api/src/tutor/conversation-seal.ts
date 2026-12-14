import { createHmac, timingSafeEqual } from 'node:crypto'

import type { TutorMessage } from '@gravitum/contracts/tutor'

export type ConversationSeal = {
  sign(messages: readonly TutorMessage[]): string
  covers(messages: readonly TutorMessage[], seal: string | undefined): boolean
}

export function createConversationSeal(secret: string): ConversationSeal {
  function sign(messages: readonly TutorMessage[]) {
    return createHmac('sha256', secret).update(JSON.stringify(messages)).digest('base64url')
  }

  return {
    sign,
    covers(messages, seal) {
      const sealed = messages.slice(0, messages.findLastIndex(message => message.role === 'assistant') + 1)

      if (sealed.length === 0) return true

      if (seal === undefined) return false

      const expected = Buffer.from(sign(sealed))
      const received = Buffer.from(seal)

      return expected.length === received.length && timingSafeEqual(expected, received)
    },
  }
}
