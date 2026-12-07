import { createClient } from '@supabase/supabase-js'

import { supabaseUrl } from './auth-service.ts'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function supabaseServiceRoleKey(): string | undefined {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || undefined
}

export function signupViaAdminEnabled(): boolean {
  return Boolean(supabaseUrl() && supabaseServiceRoleKey())
}

function explainSignupError(message: string): string {
  if (/already registered|already been registered|duplicate/i.test(message)) {
    return 'An account with that email already exists. Sign in instead.'
  }
  return message
}

export async function createUserWithoutEmailVerification(input: {
  email: string
  password: string
  userMetadata?: Record<string, unknown>
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const url = supabaseUrl()
  const serviceKey = supabaseServiceRoleKey()
  if (!url || !serviceKey) {
    return {
      ok: false,
      status: 503,
      error:
        'Sign-up is not configured. Add SUPABASE_SERVICE_ROLE_KEY (server-only) to backend/.env and restart.',
    }
  }

  const email = input.email.trim()
  const password = input.password
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, status: 400, error: 'Enter a valid email.' }
  }
  if (password.length < 6) {
    return { ok: false, status: 400, error: 'Use at least 6 characters for the password.' }
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    ...(input.userMetadata && Object.keys(input.userMetadata).length > 0
      ? { user_metadata: input.userMetadata }
      : {}),
  })
  if (error) {
    return { ok: false, status: 400, error: explainSignupError(error.message) }
  }
  return { ok: true }
}