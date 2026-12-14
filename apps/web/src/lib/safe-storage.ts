export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export function browserStorage(kind: 'local' | 'session'): KeyValueStorage | undefined {
  if (typeof window === 'undefined') return undefined

  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return undefined
  }
}

export function readStorage(storage: KeyValueStorage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function writeStorage(storage: KeyValueStorage | undefined, key: string, value: string): boolean {
  if (!storage) return false

  try {
    storage.setItem(key, value)

    return true
  } catch {
    return false
  }
}

export function readJsonStorage<T>(
  storage: KeyValueStorage | undefined,
  key: string,
  parse: (input: unknown) => { readonly success: true; readonly data: T } | { readonly success: false },
): T | undefined {
  const raw = readStorage(storage, key)

  if (raw === null) return undefined

  try {
    const parsed = parse(JSON.parse(raw))

    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}
