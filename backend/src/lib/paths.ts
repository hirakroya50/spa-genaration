import path from 'node:path'
import { fileURLToPath } from 'node:url'

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const repoRoot = path.resolve(backendRoot, '..')

export function resolveRepoPath(relative: string): string {
  const resolved = path.resolve(repoRoot, relative)
  if (!resolved.startsWith(`${repoRoot}${path.sep}`) && resolved !== repoRoot) {
    throw new Error('Path escapes repository root')
  }
  return resolved
}

export function resolveUnderRoot(root: string, ...segments: string[]): string {
  const resolved = path.resolve(root, ...segments)
  if (!resolved.startsWith(`${root}${path.sep}`) && resolved !== root) {
    throw new Error('Path escapes configured root')
  }
  return resolved
}

export { backendRoot, repoRoot }