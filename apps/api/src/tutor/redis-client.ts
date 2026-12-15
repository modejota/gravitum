import { Redis, type RedisOptions } from 'ioredis'

export const REDIS_COMMAND_TIMEOUT_MS = 1000

type ClientOverrides = Pick<RedisOptions, 'keyPrefix' | 'lazyConnect' | 'retryStrategy' | 'commandTimeout'>

export function createRedisClient(url: string, overrides: ClientOverrides = {}) {
  return new Redis(url, {
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    commandTimeout: REDIS_COMMAND_TIMEOUT_MS,
    ...overrides,
  })
}
