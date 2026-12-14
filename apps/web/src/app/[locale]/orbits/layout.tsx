import { GalleryMemoryProvider } from '#/features/three-body/gallery-memory-provider.tsx'

export default function OrbitsLayout({ children }: LayoutProps<'/[locale]/orbits'>) {
  return <GalleryMemoryProvider>{children}</GalleryMemoryProvider>
}
