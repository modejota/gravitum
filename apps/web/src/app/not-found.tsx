import Link from 'next/link'

import { ActionLink } from '#/features/book/action-link.tsx'

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-330 flex-1 flex-col items-start justify-center gap-6 px-5 py-24 sm:px-8">
      <h1 className="font-heading text-4xl md:text-5xl">Esta página no existe</h1>
      <p className="max-w-[56ch] text-xl leading-relaxed">Puede que el enlace tenga una errata. Vuelve al índice.</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ActionLink href="/">Volver al índice</ActionLink>
        <Link href="/orbits" className="text-lg italic underline underline-offset-4 hover:text-rubric">
          o ver las órbitas del libro II
        </Link>
      </div>
    </main>
  )
}
