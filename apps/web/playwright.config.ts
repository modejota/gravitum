import { env } from '@gravitum/env/e2e'
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: env.CI,
  retries: env.CI ? 2 : 0,
  reporter: env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'pnpm --filter @gravitum/api start',
      url: 'http://localhost:8787/api/health',
      reuseExistingServer: !env.CI,
    },
    {
      command: 'pnpm --filter @gravitum/web start',
      url: 'http://localhost:3000',
      reuseExistingServer: !env.CI,
    },
  ],
})
