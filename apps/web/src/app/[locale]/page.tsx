import { Home } from '#/features/home/home.tsx'
import { pageMetadata } from '#/i18n/page-metadata.ts'

export function generateMetadata() {
  return pageMetadata('home', '/')
}

export default function HomePage() {
  return <Home />
}
