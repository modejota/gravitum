import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))

const COMPOSE = ['compose', '-f', 'docker-compose.test.yml']

function run(command: string, args: readonly string[]) {
  return spawnSync(command, args, { stdio: 'inherit', cwd: ROOT }).status
}

const started = run('docker', [...COMPOSE, 'up', '-d', '--wait', 'redis'])

const tested =
  started === 0
    ? run(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'apps/api/vitest.redis.config.ts'])
    : started

run('docker', [...COMPOSE, 'down', '--volumes'])

process.exitCode = tested ?? 1
