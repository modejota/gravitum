import type { ChapterId } from '@gravitum/contracts/tutor'

export const CHAPTERS = [
  { id: 'chapter-1', numeral: 'I' },
  { id: 'chapter-2', numeral: 'II' },
  { id: 'chapter-3', numeral: 'III' },
  { id: 'chapter-4', numeral: 'IV' },
  { id: 'chapter-5', numeral: 'V' },
  { id: 'energy', numeral: 'VI' },
  { id: 'history', numeral: '' },
  { id: 'limits', numeral: '' },
] as const satisfies readonly { readonly id: ChapterId; readonly numeral: string }[]
