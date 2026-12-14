import type { ReactNode } from 'react'

type FormulaProps = { reading: string; children: ReactNode }

export function Formula({ reading, children }: FormulaProps) {
  return (
    <p className="font-heading text-3xl whitespace-nowrap italic sm:text-4xl">
      <span className="sr-only">{reading}</span>
      <span aria-hidden className="inline-flex items-center gap-3">
        {children}
      </span>
    </p>
  )
}
