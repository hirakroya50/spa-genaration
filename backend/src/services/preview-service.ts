import fs from 'node:fs'
import path from 'node:path'

import { repoRoot } from '../lib/paths.ts'
import {
  exampleFilePath,
  landingInstanceJsonPath,
  landingPreviewOrigin,
  landingPreviewProbeOrigin,
  landingPreviewUrl,
  previewOrigin,
  previewProbeOrigin,
  previewUrl,
  templateDevHint,
} from './template-registry.ts'
import type { TemplateDefinition } from './template-registry.ts'

function atomicWriteJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tmp = `${filePath}.${process.pid}.tmp`
  const body = `${JSON.stringify(data, null, 2)}\n`
  fs.writeFileSync(tmp, body, 'utf8')
  fs.renameSync(tmp, filePath)
}

/** Expose draft at template examples dir so Vite `?example=` loading works unchanged. */
export function syncDraftToPreview(
  template: TemplateDefinition,
  instanceId: string,
  config: unknown,
): string {
  const target = exampleFilePath(template, instanceId)
  atomicWriteJson(target, config)
  const landingTarget = landingInstanceJsonPath(template, instanceId)
  atomicWriteJson(landingTarget, config)
  const activeLanding = path.join(template.landingDir, 'public/site-config.json')
  if (fs.existsSync(path.dirname(activeLanding))) {
    atomicWriteJson(activeLanding, config)
  }
  return target
}

export function removePreviewFile(template: TemplateDefinition, instanceId: string): void {
  const target = exampleFilePath(template, instanceId)
  if (fs.existsSync(target)) {
    fs.unlinkSync(target)
  }
  const landingTarget = landingInstanceJsonPath(template, instanceId)
  if (fs.existsSync(landingTarget)) {
    fs.unlinkSync(landingTarget)
  }
}

export function atomicWriteJsonFile(filePath: string, data: unknown): void {
  const tmp = `${filePath}.${process.pid}.tmp`
  const body = `${JSON.stringify(data, null, 2)}\n`
  fs.writeFileSync(tmp, body, 'utf8')
  fs.renameSync(tmp, filePath)
}

export async function probeOrigin(origin: string): Promise<boolean> {
  try {
    const response = await fetch(origin, {
      signal: AbortSignal.timeout(1500),
      redirect: 'manual',
    })
    return response.status < 500
  } catch {
    return false
  }
}

export interface PreviewHealth {
  ok: boolean
  origin: string
  landingOk?: boolean
  landingOrigin?: string
  previewUrl?: string
  landingPreviewUrl?: string
  devHint: string
  landingDevHint?: string
}

export async function checkPreviewHealth(
  template: TemplateDefinition,
  instanceId?: string,
): Promise<PreviewHealth> {
  const origin = previewOrigin(template)
  const landingOrigin = landingPreviewOrigin(template)
  const [ok, landingOk] = await Promise.all([
    probeOrigin(previewProbeOrigin(template)),
    probeOrigin(landingPreviewProbeOrigin(template)),
  ])
  const landingRelative = path.relative(repoRoot, template.landingDir) || 'astro-landing-page'
  return {
    ok,
    origin,
    landingOk,
    landingOrigin,
    ...(instanceId ? { previewUrl: previewUrl(template, instanceId) } : {}),
    ...(instanceId ? { landingPreviewUrl: landingPreviewUrl(template, instanceId) } : {}),
    devHint: templateDevHint(template),
    landingDevHint: `cd ${landingRelative || 'astro-landing-page'} && npm run dev`,
  }
}