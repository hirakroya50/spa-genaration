import fs from 'node:fs'
import path from 'node:path'

export type SiteTemplate = Record<string, unknown>
export type BusinessDescription = Record<string, unknown>

function publicDir(): string {
  return path.join(process.cwd(), 'public')
}

function readJson(filePath: string): Record<string, unknown> | null {
  if (!fs.existsSync(filePath)) return null
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>
}

export function loadSiteConfig(siteId: string | null): SiteTemplate {
  const root = publicDir()
  const preferred = siteId
    ? path.join(root, 'instances', `${siteId}.json`)
    : path.join(root, 'site-config.json')
  const fallback = path.join(root, 'site-config.json')
  const chosen = fs.existsSync(preferred) ? preferred : fallback
  const site = readJson(chosen)
  if (!site) {
    throw new Error(`Site config not found at ${chosen}`)
  }
  return site
}

export function loadBusiness(businessId: unknown): BusinessDescription | null {
  if (typeof businessId !== 'string' || !businessId) return null
  return readJson(path.join(publicDir(), 'business', `${businessId}.json`))
}

export function loadSiteWithBusiness(siteId: string | null): {
  site: SiteTemplate
  business: BusinessDescription | null
} {
  const site = loadSiteConfig(siteId)
  const business = loadBusiness(site.business)
  return { site, business }
}
