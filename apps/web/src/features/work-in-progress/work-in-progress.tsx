import Link from 'next/link'
import type { ReactNode } from 'react'

type WorkInProgressProps = { title: string; summary: string; children: ReactNode }

export function WorkInProgress({ title, summary, children }: WorkInProgressProps) {
  return (
    <div className="mx-auto grid max-w-330 gap-10 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[6fr_5fr] lg:gap-16 lg:pt-14 lg:pb-24">
      <section aria-labelledby="page-title" className="flex flex-col gap-6 lg:pt-4">
        <h1 id="page-title" className="font-heading text-4xl leading-[1.08] text-balance md:text-5xl">
          {title}
        </h1>
        <p className="max-w-[56ch] text-xl leading-relaxed">{summary}</p>
        <p className="max-w-[56ch] border-y border-border py-4 text-lg text-muted-foreground italic">
          Este libro está en preparación. Mientras tanto, puedes ver su primera figura, calculada en vivo.
        </p>
        <Link href="/" className="self-start text-lg underline underline-offset-4 hover:text-rubric">
          Volver al índice
        </Link>
      </section>
      {children}
    </div>
  )
}
