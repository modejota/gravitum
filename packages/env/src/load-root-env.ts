import { existsSync } from 'node:fs'
import path from 'node:path'

function findWorkspaceRoot(directory: string): string | undefined {
  if (existsSync(path.join(directory, 'pnpm-workspace.yaml'))) {
    return directory
  }

  const parent = path.dirname(directory)

  return parent === directory ? undefined : findWorkspaceRoot(parent)
}

export function loadRootEnv(): void {
  const root = findWorkspaceRoot(process.cwd())

  if (root === undefined) {
    return
  }

  for (const file of ['.env.local', '.env']) {
    const envPath = path.join(root, file)

    if (existsSync(envPath)) {
      process.loadEnvFile(envPath)
    }
  }
}
