import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { build } from 'rolldown'

const NODE_RUNTIME = 'nodejs26.x'

const MAX_DURATION_SECONDS = 300

const [outputArgument = '.vercel/output'] = process.argv.slice(2)

const output = path.resolve(outputArgument)

const functionDirectory = path.join(output, 'functions', 'api.func')

async function writeJson(file: string, value: unknown) {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`)
}

await rm(output, { recursive: true, force: true })

await build({
  input: path.join(import.meta.dirname, '../src/vercel.ts'),
  platform: 'node',
  output: {
    file: path.join(functionDirectory, 'index.mjs'),
    format: 'esm',
    codeSplitting: false,
  },
})

await writeJson(path.join(functionDirectory, '.vc-config.json'), {
  runtime: NODE_RUNTIME,
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
  maxDuration: MAX_DURATION_SECONDS,
  environment: { NODE_ENV: 'production' },
})

await writeJson(path.join(output, 'config.json'), {
  version: 3,
  routes: [{ src: '/.*', dest: '/api' }],
})
