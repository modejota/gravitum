export type WorkerChannel<Request> = {
  post(message: Request): void
  terminate(): void
}

export type WorkerHandlers<Reply> = {
  onMessage(reply: Reply): void
  onError(error: unknown): void
}

export type WorkerFactory<Request, Reply> = (handlers: WorkerHandlers<Reply>) => WorkerChannel<Request>

export function browserWorker<Request, Reply>(create: () => Worker): WorkerFactory<Request, Reply> {
  return handlers => {
    try {
      const worker = create()
      const onMessage = (event: MessageEvent<Reply>) => handlers.onMessage(event.data)
      const onError = (event: Event) => handlers.onError(event)

      worker.addEventListener('message', onMessage)
      worker.addEventListener('error', onError)
      worker.addEventListener('messageerror', onError)

      return {
        post: message => worker.postMessage(message, { transfer: [] }),
        terminate: () => {
          worker.removeEventListener('message', onMessage)
          worker.removeEventListener('error', onError)
          worker.removeEventListener('messageerror', onError)
          worker.terminate()
        },
      }
    } catch (error) {
      queueMicrotask(() => handlers.onError(error))

      return { post: () => undefined, terminate: () => undefined }
    }
  }
}
