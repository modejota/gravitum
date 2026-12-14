import { env } from '@gravitum/env/e2e'
import { defineConfig, devices } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'

const testDir = defineBddConfig({
  features: 'e2e/features/**/*.feature',
  steps: 'e2e/steps/**/*.ts',
})

export default defineConfig({
  testDir,
  fullyParallel: true,
  expect: { timeout: 15_000 },
  forbidOnly: env.CI,
  retries: env.CI ? 2 : 0,
  reporter: env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:3000', locale: 'es-ES', trace: 'on-first-retry' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node ../api/src/server.ts',
      url: 'http://localhost:8787/api/health',
      reuseExistingServer: !env.CI,
    },
    {
      command: 'node ./node_modules/next/dist/bin/next start',
      url: 'http://localhost:3000',
      reuseExistingServer: !env.CI,
    },
  ],
})
