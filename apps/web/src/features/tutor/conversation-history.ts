import { LocaleSchema } from '@gravitum/contracts/locale'
import {
  PageContextSchema,
  SealSchema,
  TUTOR_LIMITS,
  TutorMessageSchema,
  type TutorMessage,
} from '@gravitum/contracts/tutor'
import { z } from 'zod'

const TITLE_LIMIT = 80

export const ConversationRecordSchema = z.object({
  id: z.uuid(),
  title: z.string().max(TITLE_LIMIT),
  startedOn: PageContextSchema,
  locale: LocaleSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
  messages: z.array(TutorMessageSchema).max(TUTOR_LIMITS.messages),
  seal: SealSchema.optional(),
})

export type ConversationRecord = z.infer<typeof ConversationRecordSchema>

export const ConversationOriginSchema = ConversationRecordSchema.pick({
  id: true,
  startedOn: true,
  locale: true,
  createdAt: true,
})

export type ConversationOrigin = z.infer<typeof ConversationOriginSchema>

export type ConversationHistory = {
  readonly list: () => Promise<ConversationRecord[]>
  readonly save: (record: ConversationRecord) => Promise<void>
  readonly remove: (id: string) => Promise<void>
}

export function titleOf(messages: readonly TutorMessage[]) {
  const first = messages.find(message => message.role === 'user')

  const text =
    first?.content
      .find(part => part.type === 'text')
      ?.text.replaceAll(/\s+/g, ' ')
      .trim() ?? ''

  return text.length > TITLE_LIMIT ? `${text.slice(0, TITLE_LIMIT - 1)}…` : text
}

export function newestFirst(stored: readonly unknown[]) {
  return stored
    .flatMap(item => {
      const parsed = ConversationRecordSchema.safeParse(item)

      return parsed.success ? [parsed.data] : []
    })
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
}

const DATABASE = 'gravitum'

const STORE = 'conversations'

function request<T>(source: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    source.addEventListener('success', () => resolve(source.result))
    source.addEventListener('error', () => reject(source.error))
  })
}

function transaction(source: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    source.addEventListener('complete', () => resolve())
    source.addEventListener('error', () => reject(source.error))
    source.addEventListener('abort', () => reject(source.error))
  })
}

function openDatabase() {
  const opening = indexedDB.open(DATABASE, 1)

  opening.addEventListener('upgradeneeded', () => opening.result.createObjectStore(STORE, { keyPath: 'id' }))

  return request(opening)
}

export function openConversationHistory(): ConversationHistory | undefined {
  if (typeof indexedDB === 'undefined') return undefined

  let database: Promise<IDBDatabase> | undefined

  const connect = () => {
    database ??= openDatabase().catch(error => {
      database = undefined

      throw error
    })

    return database
  }

  return {
    async list() {
      const store = (await connect()).transaction(STORE, 'readonly').objectStore(STORE)

      return newestFirst(await request(store.getAll()))
    },
    async save(record) {
      const writing = (await connect()).transaction(STORE, 'readwrite')

      writing.objectStore(STORE).put(record)
      await transaction(writing)
    },
    async remove(id) {
      const writing = (await connect()).transaction(STORE, 'readwrite')

      writing.objectStore(STORE).delete(id)
      await transaction(writing)
    },
  }
}
