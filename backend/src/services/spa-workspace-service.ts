import fs from 'node:fs'
import path from 'node:path'

import { repoRoot, resolveUnderRoot } from '../lib/paths.ts'
import { atomicWriteJsonFile } from './preview-service.ts'
import { assertSlug, workspaceDir, type TemplateDefinition } from './template-registry.ts'

export const SPA_CONFIG_SLUG = 'site'

const SKIP_DIR_NAMES = new Set([
  'node_modules',
  'dist',
  '.git',
  '.vite',
  'coverage',
  'test-results',
  'playwright-report',
])

function spasRoot(): string {
  return resolveUnderRoot(workspaceDir(), 'spas')
}

export function spaWorkspaceDir(instanceId: string): string {
  assertSlug(instanceId, 'instance ID')
  return resolveUnderRoot(spasRoot(), instanceId)
}

export function spaWorkspaceRelativePath(instanceId: string): string {
  return path.relative(repoRoot, spaWorkspaceDir(instanceId))
}

export function spaConfigPath(instanceId: string): string {
  return path.join(spaWorkspaceDir(instanceId), 'examples', `${SPA_CONFIG_SLUG}.json`)
}

function spaLooksComplete(spaDir: string): boolean {
  return (
    fs.existsSync(path.join(spaDir, 'package.json')) &&
    fs.existsSync(path.join(spaDir, 'src')) &&
    fs.existsSync(path.join(spaDir, 'index.html'))
  )
}

function shouldCopy(src: string, templateDir: string): boolean {
  const rel = path.relative(templateDir, src)
  if (!rel || rel === '.') return true
  const parts = rel.split(path.sep)
  if (parts.some((part) => SKIP_DIR_NAMES.has(part))) return false
  const base = path.basename(src)
  if (base === '.env' || base === '.DS_Store') return false
  if (base.endsWith('.tsbuildinfo')) return false
  if (base.endsWith('.test.ts') || base.endsWith('.spec.ts')) return false
  return true
}

function displayNameFromConfig(config: unknown): string | undefined {
  if (typeof config !== 'object' || config === null) return undefined
  if (!('displayName' in config)) return undefined
  const value = (config as { displayName?: unknown }).displayName
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function npmPackageName(instanceId: string, displayName?: string): string {
  const fromDisplay = displayName
    ?.toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (fromDisplay) return fromDisplay
  return instanceId
}

function adaptCopiedSpa(spaDir: string, instanceId: string, config: unknown): void {
  const viteConfigPath = path.join(spaDir, 'vite.config.ts')
  if (fs.existsSync(viteConfigPath)) {
    const original = fs.readFileSync(viteConfigPath, 'utf8')
    const updated = original.replaceAll("'../examples'", "'examples'")
    if (updated !== original) {
      fs.writeFileSync(viteConfigPath, updated, 'utf8')
    }
  }

  const mainPath = path.join(spaDir, 'src', 'main.tsx')
  if (fs.existsSync(mainPath)) {
    const original = fs.readFileSync(mainPath, 'utf8')
    const updated = original.replace(
      "const example = new URLSearchParams(window.location.search).get('example')",
      "const example = new URLSearchParams(window.location.search).get('example') || 'site'",
    )
    if (updated !== original) {
      fs.writeFileSync(mainPath, updated, 'utf8')
    }
  }

  const packageJsonPath = path.join(spaDir, 'package.json')
  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as { name?: string }
    pkg.name = npmPackageName(instanceId, displayNameFromConfig(config))
    atomicWriteJsonFile(packageJsonPath, pkg)
  }

  writeReadme(spaDir, displayNameFromConfig(config) ?? instanceId)
}

function writeReadme(spaDir: string, title: string): void {
  const body = `# ${title}

Standalone React SPA. Site content lives in \`examples/site.json\`.

## Run locally

\`\`\`bash
npm install
npm run dev
\`\`\`

Then open http://localhost:5173

## Publish to GitHub

\`\`\`bash
git init
git add .
git commit -m "Initial SPA"
\`\`\`

Create a GitHub repository and push this folder as the project root.
`
  fs.writeFileSync(path.join(spaDir, 'README.md'), body, 'utf8')
}

const SYNCED_TEMPLATE_FILES = ['src/config.ts'] as const

function syncTemplateSourceFiles(template: TemplateDefinition, spaDir: string): void {
  for (const rel of SYNCED_TEMPLATE_FILES) {
    const src = path.join(template.templateDir, rel)
    const dest = path.join(spaDir, rel)
    if (fs.existsSync(src)) {
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(src, dest)
    }
  }
}

function copyTemplateSource(template: TemplateDefinition, spaDir: string): void {
  fs.mkdirSync(spaDir, { recursive: true })
  fs.cpSync(template.templateDir, spaDir, {
    recursive: true,
    filter: (src) => shouldCopy(src, template.templateDir),
  })
}

export function writeSpaConfig(instanceId: string, config: unknown): void {
  const file = spaConfigPath(instanceId)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  atomicWriteJsonFile(file, config)
}

export function materializeSpaWorkspace(
  template: TemplateDefinition,
  instanceId: string,
  config: unknown,
): string {
  const spaDir = spaWorkspaceDir(instanceId)
  if (!spaLooksComplete(spaDir)) {
    fs.rmSync(spaDir, { recursive: true, force: true })
    copyTemplateSource(template, spaDir)
    adaptCopiedSpa(spaDir, instanceId, config)
  } else {
    const packageJsonPath = path.join(spaDir, 'package.json')
    if (fs.existsSync(packageJsonPath)) {
      const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as { name?: string }
      pkg.name = npmPackageName(instanceId, displayNameFromConfig(config))
      atomicWriteJsonFile(packageJsonPath, pkg)
    }
    writeReadme(spaDir, displayNameFromConfig(config) ?? instanceId)
    syncTemplateSourceFiles(template, spaDir)
  }
  writeSpaConfig(instanceId, config)
  return spaWorkspaceRelativePath(instanceId)
}

export function removeSpaWorkspace(instanceId: string): void {
  const spaDir = spaWorkspaceDir(instanceId)
  if (fs.existsSync(spaDir)) {
    fs.rmSync(spaDir, { recursive: true, force: true })
  }
}
