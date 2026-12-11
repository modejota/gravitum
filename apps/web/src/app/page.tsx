import type { Metadata } from 'next'

import { Home } from '#/features/home/home.tsx'

export const metadata: Metadata = {
  title: { absolute: 'Gravitum · La ley de la gravitación universal' },
  description: 'Aprende la ley de gravitación universal de Newton y explora órbitas periódicas de tres cuerpos.',
}

export default function HomePage() {
  return <Home />
}
