import type { ReactNode } from 'react'

const TONES = {
  first: 'text-body-first',
  second: 'text-body-second',
  kinetic: 'text-rubric',
} as const

export type TermTone = keyof typeof TONES

export function Term({ tone, children }: { tone: TermTone; children: ReactNode }) {
  return <span className={TONES[tone]}>{children}</span>
}
