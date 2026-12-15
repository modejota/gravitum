import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    name: 'api-redis',
    environment: 'node',
    include: ['apps/api/src/**/*.redis.test.ts'],
    env: { TEST_REDIS_URL: 'redis://127.0.0.1:6380' },
  },
})
