import { Bibliography } from '#/features/bibliography/bibliography.tsx'
import { pageMetadata } from '#/i18n/page-metadata.ts'

export function generateMetadata() {
  return pageMetadata('bibliography', '/bibliography')
}

export default function BibliographyPage() {
  return <Bibliography />
}
