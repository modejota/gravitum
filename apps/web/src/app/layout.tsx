import { TooltipProvider } from '@gravitum/ui/components/tooltip'
import type { Metadata } from 'next'
import { EB_Garamond, Geist_Mono, IM_Fell_English } from 'next/font/google'
import Link from 'next/link'

import '@gravitum/ui/globals.css'

const garamond = EB_Garamond({ variable: '--font-garamond', subsets: ['latin'], style: ['normal', 'italic'] })

const fell = IM_Fell_English({
  variable: '--font-fell',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
})

const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'Gravitum', template: '%s · Gravitum' },
  description: 'Aprende la ley de gravitación universal y explora órbitas periódicas de tres cuerpos.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${garamond.variable} ${fell.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <header className="mx-auto w-full max-w-330 px-5 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b-[3px] border-double border-ink/60 pt-5 pb-3">
              <Link href="/" className="font-heading text-2xl tracking-[0.18em] uppercase">
                Gravitum
              </Link>
              <nav aria-label="Libros">
                <ul className="flex flex-wrap gap-x-6 gap-y-1 text-lg italic">
                  <li>
                    <Link href="/gravity" className="underline-offset-4 hover:text-rubric hover:underline">
                      Libro I · La gravedad
                    </Link>
                  </li>
                  <li>
                    <Link href="/orbits" className="underline-offset-4 hover:text-rubric hover:underline">
                      Libro II · Tres cuerpos
                    </Link>
                  </li>
                </ul>
              </nav>
            </div>
          </header>
          {children}
        </TooltipProvider>
      </body>
    </html>
  )
}
