import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { fetchAuthConfig, setAccessToken } from './api'
import type { AuthConfigResponse } from './types'

export type AuthMode = 'sign-in' | 'sign-up'

interface AuthContextValue {
  ready: boolean
  authRequired: boolean
  configured: boolean
  session: Session | null
  supabase: SupabaseClient | null
  mode: AuthMode
  dialogOpen: boolean
  openAuth: (mode?: AuthMode) => void
  closeAuth: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [config, setConfig] = useState<AuthConfigResponse>({
    authRequired: false,
    configured: false,
  })
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [mode, setMode] = useState<AuthMode>('sign-in')

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    ;(async () => {
      const authConfig = await fetchAuthConfig()
      if (!active) return
      setConfig(authConfig)
      if (authConfig.configured && authConfig.supabaseUrl && authConfig.supabaseAnonKey) {
        const client = createClient(authConfig.supabaseUrl, authConfig.supabaseAnonKey)
        setSupabase(client)
        const { data } = await client.auth.getSession()
        if (active) {
          setSession(data.session)
          setAccessToken(data.session?.access_token ?? null)
        }
        const { data: sub } = client.auth.onAuthStateChange((_event, next) => {
          setSession(next)
          setAccessToken(next?.access_token ?? null)
        })
        unsubscribe = () => sub.subscription.unsubscribe()
      }
    })()
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true)
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const openAuth = useCallback((next: AuthMode = 'sign-in') => {
    setMode(next)
    setDialogOpen(true)
  }, [])

  const closeAuth = useCallback(() => setDialogOpen(false), [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setAccessToken(null)
  }, [supabase])

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      authRequired: Boolean(config.authRequired),
      configured: Boolean(config.configured && supabase),
      session,
      supabase,
      mode,
      dialogOpen,
      openAuth,
      closeAuth,
      signOut,
    }),
    [ready, config.authRequired, supabase, session, mode, dialogOpen, openAuth, closeAuth, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}