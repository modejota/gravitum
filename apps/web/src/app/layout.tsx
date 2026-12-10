import { TooltipProvider } from '@gravitum/ui/components/tooltip'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'

import '@gravitum/ui/globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Gravitum',
  description: 'Aprende la ley de gravitación universal y explora órbitas periódicas de tres cuerpos.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  )
}
