import type { ReactNode } from 'react'

const SECTION_FRAME = 'mx-auto max-w-330 px-5 py-14 sm:px-8 lg:py-16'

export function PageSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="deferred-section border-t border-border">
      <div className={`${SECTION_FRAME} flex flex-col gap-10`}>
        <h2 id={id} className="font-heading text-4xl leading-tight">
          {title}
        </h2>
        {children}
      </div>
    </section>
  )
}
