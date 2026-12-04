import { createClient, type User } from '@supabase/supabase-js'

export interface AuthPublicConfig {
  authRequired: boolean
  configured: boolean
  supabaseUrl?: string
  supabaseAnonKey?: string
}

export function deriveSupabaseUrlFromDbUrl(dbUrl: string): string | undefined {
  const match = dbUrl.match(/@db\.([^.]+)\.supabase\.co/)
  if (!match?.[1]) return undefined
  return `https://${match[1]}.supabase.co`
}

export function supabaseUrl(): string | undefined {
  const explicit = process.env.SUPABASE_URL?.trim()
  if (explicit) return explicit
  const dbUrl = process.env.DB_URL?.trim()
  if (dbUrl) return deriveSupabaseUrlFromDbUrl(dbUrl)
  return undefined
}

function supabaseAnonKey(): string | undefined {
  return (
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    undefined
  )
}

export function authRequired(): boolean {
  return Boolean(supabaseUrl())
}

export function authEnabled(): boolean {
  return Boolean(supabaseUrl() && supabaseAnonKey())
}

export function getAuthPublicConfig(): AuthPublicConfig {
  const url = supabaseUrl()
  const key = supabaseAnonKey()
  if (!url) {
    return { authRequired: false, configured: false }
  }
  return {
    authRequired: true,
    configured: Boolean(key),
    ...(url ? { supabaseUrl: url } : {}),
    ...(key ? { supabaseAnonKey: key } : {}),
  }
}

export async function verifyAccessToken(token: string): Promise<User | null> {
  const url = supabaseUrl()
  const key = supabaseAnonKey()
  if (!url || !key || !token.trim()) return null
  const client = createClient(url, key)
  const { data, error } = await client.auth.getUser(token.trim())
  if (error || !data.user) return null
  return data.user
}

export function readBearerToken(authorization: string | undefined): string | null {
  if (!authorization?.startsWith('Bearer ')) return null
  const token = authorization.slice('Bearer '.length).trim()
  return token || null
}