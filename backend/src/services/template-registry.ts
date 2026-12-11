import fs from 'node:fs'
import path from 'node:path'

import { backendRoot, repoRoot, resolveRepoPath, resolveUnderRoot } from '../lib/paths.ts'

export const DEFAULT_TEMPLATE_ID = 'safi-root'

const SLUG_PATTERN = /^[a-z0-9-]+$/
const EXAMPLE_NAME_PATTERN = /^[a-z0-9-]+\.json$/
const GENERATED_INSTANCE_SLUG = /^inst-[a-z0-9]+$/

export function isGeneratedInstanceSlug(slug: string): boolean {
  return GENERATED_INSTANCE_SLUG.test(slug)
}

export interface TemplateDefinition {
  id: string
  name: string
  templateDir: string
  examplesDir: string
  landingDir: string
  schemaPath: string
  previewPort: number
  landingPreviewPort: number
  defaultSeed: string
  examples: string[]
}

function envPath(key: string, fallbackRelative: string): string {
  const raw = process.env[key]
  if (raw?.trim()) {
    return path.isAbsolute(raw) ? raw : resolveRepoPath(raw)
  }
  return resolveRepoPath(fallbackRelative)
}

function listExampleSlugs(examplesDir: string): string[] {
  if (!fs.existsSync(examplesDir)) return []
  return fs
    .readdirSync(examplesDir)
    .filter((name) => EXAMPLE_NAME_PATTERN.test(name))
    .map((name) => name.replace(/\.json$/, ''))
    .filter((slug) => !isGeneratedInstanceSlug(slug))
    .sort()
}

const definitions: TemplateDefinition[] = [
  {
    id: 'safi-root',
    name: 'SAFI Root Template',
    templateDir: envPath('SAFI_TEMPLATE_DIR', 'safi-root-template/template'),
    examplesDir: path.resolve(
      envPath('SAFI_TEMPLATE_DIR', 'safi-root-template/template'),
      '..',
      'examples',
    ),
    landingDir: envPath('ASTRO_LANDING_DIR', 'astro-landing-page'),
    schemaPath: resolveRepoPath('schemas/sow-00-02/site-template.schema.json'),
    previewPort: 5173,
    landingPreviewPort: 4321,
    defaultSeed: 'lotus-website',
    examples: [],
  },
  {
    id: 'kolkata-coffee',
    name: 'Kolkata Coffee',
    templateDir: envPath('COFFEE_TEMPLATE_DIR', 'kolkata-coffee-temp/template'),
    examplesDir: path.resolve(
      envPath('COFFEE_TEMPLATE_DIR', 'kolkata-coffee-temp/template'),
      '..',
      'examples',
    ),
    landingDir: envPath('ASTRO_LANDING_DIR', 'astro-landing-page'),
    schemaPath: resolveRepoPath('kolkata-coffee-temp/schemas/instance-config.schema.json'),
    previewPort: 5183,
    landingPreviewPort: 4321,
    defaultSeed: 'coffee',
    examples: [],
  },
].map((item) => ({
  ...item,
  examples: listExampleSlugs(item.examplesDir),
}))

export function listTemplates(): TemplateDefinition[] {
  return definitions.map(({ examples, ...rest }) => ({
    ...rest,
    examples: [...examples],
  }))
}

export function getTemplate(templateId: string): TemplateDefinition | undefined {
  const found = definitions.find((t) => t.id === templateId)
  if (!found) return undefined
  return { ...found, examples: [...found.examples] }
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug)
}

export function assertSlug(slug: string, label = 'slug'): void {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(`Invalid ${label}`)
  }
}

export function assertSeedExample(slug: string, template: TemplateDefinition): void {
  assertSlug(slug, 'example name')
  if (!template.examples.includes(slug)) {
    throw new Error(`Unknown example: ${slug}`)
  }
}

export function exampleFilePath(template: TemplateDefinition, slug: string): string {
  assertSlug(slug, 'example or instance slug')
  return resolveUnderRoot(template.examplesDir, `${slug}.json`)
}

export function readExampleJson(template: TemplateDefinition, slug: string): unknown {
  const file = exampleFilePath(template, slug)
  if (!fs.existsSync(file)) {
    throw new Error(`Example file not found: ${slug}`)
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

export function previewOrigin(template: TemplateDefinition): string {
  const host = process.env.PREVIEW_HOST?.trim() || 'localhost'
  return `http://${host}:${template.previewPort}`
}

/** Host browsers cannot reach from inside Docker; defaults to localhost for health probes. */
export function previewProbeOrigin(template: TemplateDefinition): string {
  const host =
    process.env.PREVIEW_PROBE_HOST?.trim() ||
    process.env.PREVIEW_HOST?.trim() ||
    'localhost'
  return `http://${host}:${template.previewPort}`
}

export function previewUrl(template: TemplateDefinition, instanceId: string): string {
  assertSlug(instanceId, 'instance ID')
  return `${previewOrigin(template)}/?example=${instanceId}`
}

export function landingPreviewOrigin(template: TemplateDefinition): string {
  const host = process.env.PREVIEW_HOST?.trim() || 'localhost'
  return `http://${host}:${template.landingPreviewPort}`
}

export function landingPreviewProbeOrigin(template: TemplateDefinition): string {
  const host =
    process.env.PREVIEW_PROBE_HOST?.trim() ||
    process.env.PREVIEW_HOST?.trim() ||
    'localhost'
  return `http://${host}:${template.landingPreviewPort}`
}

export function landingPreviewUrl(template: TemplateDefinition, instanceId: string): string {
  assertSlug(instanceId, 'instance ID')
  return `${landingPreviewOrigin(template)}/?site=${instanceId}`
}

export function landingInstanceJsonPath(template: TemplateDefinition, instanceId: string): string {
  assertSlug(instanceId, 'instance ID')
  return resolveUnderRoot(template.landingDir, `public/instances/${instanceId}.json`)
}

export function templateDevHint(template: TemplateDefinition): string {
  const relative = path.relative(repoRoot, template.templateDir) || template.templateDir
  return `cd ${relative} && npm run dev`
}

export function workspaceDir(): string {
  const raw = process.env.WORKSPACE_DIR?.trim()
  let dir: string
  if (raw) {
    dir = path.isAbsolute(raw) ? raw : path.resolve(backendRoot, raw)
  } else {
    dir = path.resolve(repoRoot, 'workspace')
  }
  const allowedRoot = repoRoot
  if (!dir.startsWith(`${allowedRoot}${path.sep}`) && dir !== allowedRoot) {
    throw new Error('WORKSPACE_DIR must stay inside the repository')
  }
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  return dir
}