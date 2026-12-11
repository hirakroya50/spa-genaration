import type { TemplateDefinition } from './template-registry.ts'
import { landingPreviewUrl, previewUrl } from './template-registry.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isSiteTemplateShape(value: unknown): boolean {
  if (!isRecord(value)) return false
  return value.schema_version === '1.0.0' && isRecord(value.landing)
}

export function displayNameFromConfig(value: unknown, fallback: string): string {
  if (!isRecord(value)) return fallback
  const landing = value.landing
  if (isRecord(landing) && typeof landing.headline === 'string' && landing.headline.trim()) {
    return landing.headline.trim()
  }
  if (typeof value.name === 'string' && value.name.trim()) return value.name.trim()
  if (typeof value.displayName === 'string' && value.displayName.trim()) {
    return value.displayName.trim()
  }
  return fallback
}

export function stripInstanceLinks(config: unknown): unknown {
  if (!isRecord(config)) return config
  const { links: _links, ...rest } = config
  return rest
}

export function injectInstanceLinks(
  template: TemplateDefinition,
  instanceId: string,
  config: unknown,
): unknown {
  if (!isRecord(config)) return config
  const orderingApp = previewUrl(template, instanceId)
  const landing = landingPreviewUrl(template, instanceId)
  const links = {
    orderingApp,
    landing,
  }
  return { ...config, links }
}