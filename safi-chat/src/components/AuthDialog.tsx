import { CheckIcon, Loader2Icon } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth'
import { registerViaServer } from '@/lib/register'
import { cn } from '@/lib/utils'

const perks = [
  'Save every project in your private workspace',
  'Live mobile preview before you publish',
  'Edit copy in chat—no design tools required',
] as const

function explain(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.'
  if (/already registered|already been registered/i.test(message)) {
    return 'An account with that email already exists. Sign in instead.'
  }
  if (/email not confirmed/i.test(message)) {
    return 'Your account is not active yet. Try signing in again, or contact support.'
  }
  if (/failed to fetch|network/i.test(message)) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return message
}

export function AuthDialog() {
  const { configured, dialogOpen, mode, openAuth, closeAuth, supabase } = useAuth()
  const titleId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!dialogOpen) return
    setError('')
  }, [dialogOpen, mode])

  const validate = (): string => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email.'
    if (password.length < 6) return 'Use at least 6 characters for the password.'
    return ''
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    if (!supabase) {
      setError('Authentication is not configured yet.')
      return
    }
    setPending(true)
    setError('')
    try {
      if (mode === 'sign-in') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) throw signInError
        closeAuth()
        return
      }
      const registered = await registerViaServer({
        email: email.trim(),
        password,
      })
      if (!registered.ok) throw new Error(registered.error)
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) throw signInError
      closeAuth()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed'
      setError(explain(message))
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeAuth()}>
      <DialogContent
        showCloseButton
        className={cn(
          'auth-dialog gap-0 overflow-hidden p-0 sm:max-w-[44rem]',
          configured && 'sm:grid sm:grid-cols-[1.05fr_1fr]',
        )}
        aria-labelledby={titleId}
      >
        {configured ? <AuthDialogPanel mode={mode} /> : null}
        <div className="flex flex-col gap-4 p-6 sm:p-7">
          <DialogHeader className="text-left">
            <DialogTitle id={titleId} className="text-xl font-semibold">
              {mode === 'sign-in' ? 'Welcome back' : 'Create your free account'}
            </DialogTitle>
            <DialogDescription className="text-base">
              {mode === 'sign-in'
                ? 'Sign in to open your projects and live previews.'
                : 'Join thousands of US owners using AI to launch customer-ready sites faster.'}
            </DialogDescription>
          </DialogHeader>
          {!configured ? (
            <p className="text-muted-foreground text-sm">
              Your <code className="text-xs">DB_URL</code> is set, but the server still needs the public
              Supabase key. In Supabase → Project Settings → API, copy the <strong>anon public</strong>{' '}
              key (or publishable key) into <code className="text-xs">SUPABASE_ANON_KEY</code> in{' '}
              <code className="text-xs">backend/.env</code>, then restart the backend.
            </p>
          ) : (
            <form className="flex flex-col gap-3" onSubmit={submit}>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="auth-email">
                  Work email
                </label>
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@yourbusiness.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" htmlFor="auth-password">
                  Password
                </label>
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              {error ? <p className="text-destructive text-sm">{error}</p> : null}
              <Button type="submit" className="h-10 w-full" disabled={pending}>
                {pending ? <Loader2Icon className="size-4 animate-spin" /> : null}
                {mode === 'sign-in' ? 'Sign in' : 'Create free account'}
              </Button>
              <button
                type="button"
                className="text-muted-foreground text-sm underline-offset-4 hover:text-foreground hover:underline"
                onClick={() => openAuth(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
              >
                {mode === 'sign-in' ? 'Need an account? Sign up free' : 'Already have an account? Sign in'}
              </button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AuthDialogPanel({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  return (
    <div className="auth-dialog__panel hidden flex-col justify-between p-7 text-white sm:flex">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-amber-200 uppercase">SAFI Studio</p>
        <h2 className="mt-4 text-2xl leading-snug font-semibold text-balance">
          {mode === 'sign-in'
            ? 'Your projects and previews are waiting.'
            : 'Launch a site you’re proud to share.'}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-stone-200/90">
          Built for restaurants, salons, contractors, and practices across the US—professional copy and
          layout without an agency retainer.
        </p>
      </div>
      <ul className="mt-8 space-y-3">
        {perks.map((perk) => (
          <li key={perk} className="flex items-start gap-2.5 text-sm text-stone-100">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden />
            {perk}
          </li>
        ))}
      </ul>
    </div>
  )
}