import path from 'node:path'

import { env } from '@gravitum/env/web'
import type { NextConfig } from 'next'

const monorepoRoot = path.resolve(import.meta.dirname, '../..')

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  output: 'standalone',
  poweredByHeader: false,
  allowedDevOrigins: env.ALLOWED_DEV_ORIGINS,
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  experimental: {
    turbopackRustReactCompiler: true,
    useTypeScriptCli: true,
    inlineCss: true,
  },
  rewrites: () =>
    Promise.resolve([
      {
        source: '/api/:path*',
        destination: `${env.API_URL}/api/:path*`,
      },
    ]),
}

export default nextConfig
