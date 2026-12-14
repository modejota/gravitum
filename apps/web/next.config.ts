import path from 'node:path'

import { env } from '@gravitum/env/web'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const monorepoRoot = path.resolve(import.meta.dirname, '../..')

const development = env.NODE_ENV === 'development'

function contentSecurityPolicy() {
  const directives = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", ...(development ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", 'data:'],
    'worker-src': ["'self'", 'blob:'],
    'connect-src': ["'self'", ...(development ? ['ws:'] : [])],
    'frame-ancestors': ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  }

  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ')
}

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=()',
  },
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  output: 'standalone',
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  allowedDevOrigins: env.ALLOWED_DEV_ORIGINS,
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  experimental: {
    turbopackRustReactCompiler: true,
    useTypeScriptCli: true,
    inlineCss: true,
  },
  headers: () => Promise.resolve([{ source: '/:path*', headers: securityHeaders }]),
  rewrites: () =>
    Promise.resolve([
      {
        source: '/api/:path*',
        destination: `${env.API_URL}/api/:path*`,
      },
    ]),
}

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

export default withNextIntl(nextConfig)
