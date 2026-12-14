import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'

export type Visitor = { readonly remote: string; readonly forwardedFor?: string }

export function connection(visitor: Visitor) {
  const socket = new Socket()

  Object.defineProperty(socket, 'remoteAddress', { value: visitor.remote })

  const incoming = new IncomingMessage(socket)

  if (visitor.forwardedFor) incoming.headers['x-forwarded-for'] = visitor.forwardedFor

  return { incoming, outgoing: new ServerResponse(incoming) }
}
