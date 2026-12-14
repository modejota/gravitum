import { GravityBook } from '#/features/gravity/gravity-book.tsx'
import { LabsProvider } from '#/features/labs/labs-provider.tsx'
import { pageMetadata } from '#/i18n/page-metadata.ts'

export function generateMetadata() {
  return pageMetadata('gravity', '/gravity')
}

export default function GravityLessonPage() {
  return (
    <LabsProvider>
      <GravityBook />
    </LabsProvider>
  )
}
