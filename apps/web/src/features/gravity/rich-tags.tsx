import type { ReactNode } from 'react'

import { Cite } from '#/features/bibliography/citations.tsx'
import { LEAD_TAG } from '#/features/book/lead-tag.tsx'
import { Term } from '#/features/book/term.tsx'
import { BOOK_SOURCES } from '#/features/gravity/book-sources.ts'

const CITATIONS = Object.fromEntries(BOOK_SOURCES.map(id => [id, () => <Cite sources={BOOK_SOURCES} id={id} />]))

export const BOOK_TAGS = {
  ...CITATIONS,
  em: (chunks: ReactNode) => <em>{chunks}</em>,
  ...LEAD_TAG,
  first: (chunks: ReactNode) => (
    <Term tone="first">
      <em>{chunks}</em>
    </Term>
  ),
  second: (chunks: ReactNode) => (
    <Term tone="second">
      <em>{chunks}</em>
    </Term>
  ),
}
