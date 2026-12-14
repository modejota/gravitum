import { ThreeBodyBook } from '#/features/three-body/three-body-book.tsx'
import { pageMetadata } from '#/i18n/page-metadata.ts'

export function generateMetadata() {
  return pageMetadata('orbits', '/orbits')
}

export default function OrbitsPage() {
  return <ThreeBodyBook />
}
