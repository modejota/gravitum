export const KONAMI_CODE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const

export function recordKey(history: readonly string[], key: string) {
  const pressed = key.length === 1 ? key.toLowerCase() : key

  return [...history, pressed].slice(-KONAMI_CODE.length)
}

export function isKonami(history: readonly string[]) {
  return history.length === KONAMI_CODE.length && history.every((key, index) => key === KONAMI_CODE[index])
}
