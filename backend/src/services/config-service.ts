import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { resolveUnderRoot } from '../lib/paths.ts'
import { removePreviewFile, syncDraftToPreview, atomicWriteJsonFile } from './preview-service.ts'
import {
  materializeSpaWorkspace,
  removeSpaWorkspace,
  spaWorkspaceRelativePath,
} from './spa-workspace-service.ts'
import {
  assertSeedExample,
  assertSlug,
  getTemplate,
  landingPreviewUrl,
  previewUrl,
  readExampleJson,
  workspaceDir,
  type TemplateDefinition,
} from './template-registry.ts'
import {
  displayNameFromConfig,
  injectInstanceLinks,
  stripInstanceLinks,
} from './site-template.ts'
import { normalizeConfigForSchema, validateConfig } from './validation.ts'

const INSTANCE_DIR = 'instances'

export interface GithubPublishState {
  owner: string
  repo: string
  branch: string
  htmlUrl: string
  pushedAt: string
}

export interface InstanceMeta {
  id: string
  templateId: string
  seedExample: string
  createdAt: string
  updatedAt: string
  ownerId?: string
  github?: GithubPublishState
}

export interface InstanceRecord extends InstanceMeta {
  previewUrl: string
  landingPreviewUrl: string
  displayName: string
  spaPath: string
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

function instancesRoot(): string {
  return resolveUnderRoot(workspaceDir(), INSTANCE_DIR)
}

function instanceDir(instanceId: string): string {
  assertSlug(instanceId, 'instance ID')
  return resolveUnderRoot(instancesRoot(), instanceId)
}

function metaPath(instanceId: string): string {
  return path.join(instanceDir(instanceId), 'meta.json')
}

function draftPath(instanceId: string): string {
  return path.join(instanceDir(instanceId), 'draft.json')
}

function messagesPath(instanceId: string): string {
  return path.join(instanceDir(instanceId), 'messages.json')
}

function displayNameFromDraft(instanceId: string): string {
  try {
    const draft = JSON.parse(fs.readFileSync(draftPath(instanceId), 'utf8'))
    return displayNameFromConfig(draft, instanceId)
  } catch {
    /* ignore unreadable drafts */
  }
  return instanceId
}

function prepareDraftForSave(
  template: TemplateDefinition,
  instanceId: string,
  config: unknown,
): unknown {
  const prepared = normalizeConfigForSchema(config)
  const stripped = stripInstanceLinks(prepared)
  const validation = validateConfig(template, stripped)
  if (!validation.valid) {
    const message = validation.errors.join('; ')
    const err = new Error(message)
    ;(err as Error & { status: number }).status = 400
    throw err
  }
  return injectInstanceLinks(template, instanceId, stripped)
}

function newInstanceId(): string {
  return `inst-${crypto.randomBytes(6).toString('hex')}`
}

function readMeta(instanceId: string): InstanceMeta {
  const raw = fs.readFileSync(metaPath(instanceId), 'utf8')
  return JSON.parse(raw) as InstanceMeta
}

function requireTemplate(meta: InstanceMeta): TemplateDefinition {
  const template = getTemplate(meta.templateId)
  if (!template) {
    throw new Error(`Unknown template: ${meta.templateId}`)
  }
  return template
}

export function listInstances(ownerId?: string): InstanceRecord[] {
  const root = instancesRoot()
  if (!fs.existsSync(root)) return []
  return fs
    .readdirSync(root)
    .filter((name) => isValidInstanceDir(name))
    .map((id) => getInstance(id))
    .filter((item): item is InstanceRecord => item !== null)
    .filter((item) => instanceVisibleToOwner(item, ownerId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

function instanceVisibleToOwner(instance: InstanceRecord, ownerId?: string): boolean {
  if (!ownerId) return true
  if (!instance.ownerId) return true
  return instance.ownerId === ownerId
}

export function assertInstanceAccess(instanceId: string, ownerId?: string): void {
  if (!ownerId) return
  const meta = readMetaIfExists(instanceId)
  if (!meta) return
  if (!meta.ownerId) {
    assignInstanceOwner(instanceId, ownerId)
    return
  }
  if (meta.ownerId !== ownerId) {
    const err = new Error('Instance not found')
    ;(err as Error & { status: number }).status = 404
    throw err
  }
}

function readMetaIfExists(instanceId: string): InstanceMeta | null {
  if (!fs.existsSync(metaPath(instanceId))) return null
  return readMeta(instanceId)
}

function isValidInstanceDir(name: string): boolean {
  if (!/^[a-z0-9-]+$/.test(name)) return false
  const dir = path.join(instancesRoot(), name)
  return fs.existsSync(path.join(dir, 'meta.json')) && fs.existsSync(path.join(dir, 'draft.json'))
}

export function getInstance(instanceId: string): InstanceRecord | null {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) return null
  const meta = readMeta(instanceId)
  const template = requireTemplate(meta)
  return {
    ...meta,
    previewUrl: previewUrl(template, instanceId),
    landingPreviewUrl: landingPreviewUrl(template, instanceId),
    displayName: displayNameFromDraft(instanceId),
    spaPath: spaWorkspaceRelativePath(instanceId),
  }
}

export function getDraft(instanceId: string): unknown {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(draftPath(instanceId))) {
    throw new Error('Instance not found')
  }
  return JSON.parse(fs.readFileSync(draftPath(instanceId), 'utf8'))
}

export function createInstance(
  templateId: string,
  seedExample?: string,
  ownerId?: string,
): InstanceRecord {
  const template = getTemplate(templateId)
  if (!template) {
    throw new Error(`Unknown template: ${templateId}`)
  }
  const seed = seedExample ?? template.defaultSeed
  assertSeedExample(seed, template)

  const id = newInstanceId()
  const config = prepareDraftForSave(template, id, readExampleJson(template, seed))
  const now = new Date().toISOString()
  const meta: InstanceMeta = {
    id,
    templateId,
    seedExample: seed,
    createdAt: now,
    updatedAt: now,
    ...(ownerId ? { ownerId } : {}),
  }

  persistNewInstance(id, meta, template, config)
  return toRecord(meta, template)
}

function persistNewInstance(
  id: string,
  meta: InstanceMeta,
  template: TemplateDefinition,
  config: unknown,
): void {
  fs.mkdirSync(instanceDir(id), { recursive: true })
  try {
    atomicWriteJsonFile(metaPath(id), meta)
    atomicWriteJsonFile(draftPath(id), config)
    materializeSpaWorkspace(template, id, config)
    syncDraftToPreview(template, id, config)
  } catch (error) {
    removePreviewFile(template, id)
    removeSpaWorkspace(id)
    fs.rmSync(instanceDir(id), { recursive: true, force: true })
    throw error
  }
}

function toRecord(meta: InstanceMeta, template: TemplateDefinition): InstanceRecord {
  return {
    ...meta,
    previewUrl: previewUrl(template, meta.id),
    landingPreviewUrl: landingPreviewUrl(template, meta.id),
    displayName: displayNameFromDraft(meta.id),
    spaPath: spaWorkspaceRelativePath(meta.id),
  }
}

export function createInstanceFromConfig(
  templateId: string,
  config: unknown,
  ownerId?: string,
): InstanceRecord {
  const template = getTemplate(templateId)
  if (!template) {
    throw new Error(`Unknown template: ${templateId}`)
  }

  const id = newInstanceId()
  const prepared = prepareDraftForSave(template, id, config)
  const now = new Date().toISOString()
  const meta: InstanceMeta = {
    id,
    templateId,
    seedExample: 'generated',
    createdAt: now,
    updatedAt: now,
    ...(ownerId ? { ownerId } : {}),
  }

  persistNewInstance(id, meta, template, prepared)
  return toRecord(meta, template)
}

export function assignInstanceOwner(instanceId: string, ownerId: string): InstanceRecord {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  const meta = readMeta(instanceId)
  if (meta.ownerId) return toRecord(meta, requireTemplate(meta))
  const template = requireTemplate(meta)
  const updated: InstanceMeta = { ...meta, ownerId, updatedAt: new Date().toISOString() }
  atomicWriteJsonFile(metaPath(instanceId), updated)
  return toRecord(updated, template)
}

export function getMessages(instanceId: string): ChatTurn[] {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(messagesPath(instanceId))) return []
  const raw = JSON.parse(fs.readFileSync(messagesPath(instanceId), 'utf8')) as unknown
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    if (
      typeof item === 'object' &&
      item !== null &&
      'role' in item &&
      'content' in item &&
      (item.role === 'user' || item.role === 'assistant') &&
      typeof item.content === 'string'
    ) {
      return [{ role: item.role, content: item.content }]
    }
    return []
  })
}

export function saveMessages(instanceId: string, messages: ChatTurn[]): void {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  atomicWriteJsonFile(messagesPath(instanceId), messages)
}

export function clearMessages(instanceId: string): void {
  saveMessages(instanceId, [])
}

export function saveDraft(instanceId: string, config: unknown): InstanceRecord {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  const meta = readMeta(instanceId)
  const template = requireTemplate(meta)
  const prepared = prepareDraftForSave(template, instanceId, config)

  const updated: InstanceMeta = { ...meta, updatedAt: new Date().toISOString() }
  atomicWriteJsonFile(draftPath(instanceId), prepared)
  atomicWriteJsonFile(metaPath(instanceId), updated)
  materializeSpaWorkspace(template, instanceId, prepared)
  syncDraftToPreview(template, instanceId, prepared)

  return toRecord(updated, template)
}

export function deleteInstance(instanceId: string): void {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  const meta = readMeta(instanceId)
  const template = requireTemplate(meta)
  removePreviewFile(template, instanceId)
  removeSpaWorkspace(instanceId)
  fs.rmSync(instanceDir(instanceId), { recursive: true, force: true })
}

export function updateGithubPublish(
  instanceId: string,
  github: GithubPublishState,
): InstanceRecord {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  const meta = readMeta(instanceId)
  const template = requireTemplate(meta)
  const updated: InstanceMeta = {
    ...meta,
    github,
    updatedAt: new Date().toISOString(),
  }
  atomicWriteJsonFile(metaPath(instanceId), updated)
  return toRecord(updated, template)
}

export function ensureInstanceSpa(instanceId: string): InstanceRecord {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  const meta = readMeta(instanceId)
  const template = requireTemplate(meta)
  materializeSpaWorkspace(template, instanceId, getDraft(instanceId))
  return toRecord(meta, template)
}

export function resyncPreview(instanceId: string): InstanceRecord {
  assertSlug(instanceId, 'instance ID')
  if (!fs.existsSync(metaPath(instanceId))) {
    throw new Error('Instance not found')
  }
  const meta = readMeta(instanceId)
  const template = requireTemplate(meta)
  const config = getDraft(instanceId)
  materializeSpaWorkspace(template, instanceId, config)
  syncDraftToPreview(template, instanceId, config)
  return toRecord(meta, template)
}