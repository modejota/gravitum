import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*'],
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      exclude: ['**/*.test.ts', '**/evals/**', '**/server.ts', '**/vercel.ts'],
    },
  },
})
