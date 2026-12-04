import { Loader2Icon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { AuthDialog } from '@/components/AuthDialog'
import { ChatPanel } from '@/components/ChatPanel'
import { LandingPage } from '@/components/LandingPage'
import { PreviewPane } from '@/components/PreviewPane'
import { Sidebar } from '@/components/Sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAuth } from '@/lib/auth'
import { listInstances, loadInstance } from '@/lib/api'
import type { ChatTurn, InstanceSummary } from '@/lib/types'

export default function App() {
  const { ready, authRequired, session, openAuth, signOut } = useAuth()
  const [instances, setInstances] = useState<InstanceSummary[]>([])
  const [current, setCurrent] = useState<InstanceSummary | null>(null)
  const [messages, setMessages] = useState<ChatTurn[]>([])
  const [previewOpen, setPreviewOpen] = useState(true)
  const [status, setStatus] = useState('')
  const [routeId, setRouteId] = useState<string | null>(null)

  const refreshInstances = useCallback(async () => {
    if (!session) {
      setInstances([])
      return
    }
    const rows = await listInstances()
    setInstances(rows)
  }, [session])

  const openInstance = useCallback(async (instanceId: string) => {
    const data = await loadInstance(instanceId)
    setCurrent(data.instance)
    setMessages(data.messages)
    setPreviewOpen(true)
    setRouteId(instanceId)
    history.replaceState(null, '', `#/i/${instanceId}`)
  }, [])

  const startNewChat = useCallback(() => {
    setCurrent(null)
    setMessages([])
    setPreviewOpen(true)
    setRouteId(null)
    setStatus('')
    history.replaceState(null, '', '#/')
  }, [])

  useEffect(() => {
    const syncRoute = () => {
      const hash = location.hash || '#/'
      const match = hash.match(/^#\/i\/([a-z0-9-]+)/)
      if (match) {
        setRouteId(match[1])
        return
      }
      setRouteId(null)
    }
    syncRoute()
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    if (!ready) return
    if (authRequired && !session) {
      setCurrent(null)
      setMessages([])
      setInstances([])
      if (location.hash && location.hash !== '#/') {
        history.replaceState(null, '', '#/')
      }
      return
    }
    refreshInstances().catch((error) => {
      setStatus(error instanceof Error ? error.message : 'Could not load projects')
    })
  }, [ready, authRequired, session, refreshInstances])

  useEffect(() => {
    if (!ready) return
    if (authRequired && !session) return
    if (!routeId) return
    openInstance(routeId).catch((error) => {
      setStatus(error instanceof Error ? error.message : 'Could not load project')
    })
  }, [ready, authRequired, session, routeId, openInstance])

  const handleInstance = useCallback(
    (instance: InstanceSummary, created: boolean) => {
      setCurrent(instance)
      if (created) {
        history.replaceState(null, '', `#/i/${instance.id}`)
        setRouteId(instance.id)
        void loadInstance(instance.id)
          .then((data) => setMessages(data.messages))
          .catch(() => {})
      }
      refreshInstances().catch(() => {})
    },
    [refreshInstances],
  )

  if (!ready) {
    return (
      <div className="builder-boot flex h-screen flex-col items-center justify-center gap-4">
        <span className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-2xl text-lg font-bold shadow-lg">
          S
        </span>
        <Loader2Icon className="text-muted-foreground size-5 animate-spin" aria-label="Loading" />
      </div>
    )
  }

  if (authRequired && !session) {
    return (
      <TooltipProvider>
        <LandingPage
          onSignIn={() => openAuth('sign-in')}
          onSignUp={() => openAuth('sign-up')}
        />
        <AuthDialog />
      </TooltipProvider>
    )
  }

  const isNewChat = !current && messages.length === 0 && !routeId

  return (
    <TooltipProvider>
      <div className="builder-shell text-foreground flex h-screen min-h-0">
        <Sidebar
          instances={instances}
          activeId={current?.id ?? null}
          isNewChat={isNewChat}
          userEmail={session?.user.email}
          onNewChat={startNewChat}
          onOpen={(id) => {
            history.replaceState(null, '', `#/i/${id}`)
            setRouteId(id)
          }}
          onSignOut={() => {
            void signOut()
            startNewChat()
          }}
        />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          {!isNewChat ? (
            <header className="builder-topbar flex shrink-0 items-center justify-between border-b px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold tracking-tight">
                  {current?.displayName || 'Project chat'}
                </p>
                <p className="text-muted-foreground text-xs">
                  Changes apply to your draft instantly in the preview.
                </p>
              </div>
              {current ? (
                <button
                  type="button"
                  className="text-primary hover:text-primary/80 shrink-0 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium transition-colors"
                  onClick={() => setPreviewOpen((value) => !value)}
                >
                  {previewOpen ? 'Hide preview' : 'Show preview'}
                </button>
              ) : null}
            </header>
          ) : null}
          <div
            className={
              current && previewOpen
                ? 'grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2'
                : 'min-h-0 flex-1'
            }
          >
            <section className="relative flex min-h-0 min-w-0 flex-col">
              <ChatPanel
                instanceId={current?.id ?? null}
                initialMessages={messages}
                onInstance={handleInstance}
                onStatus={setStatus}
              />
            </section>
            {current && previewOpen ? (
              <PreviewPane
                instance={current}
                open={previewOpen}
                onToggle={() => setPreviewOpen((value) => !value)}
                onInstance={(instance) => setCurrent(instance)}
                onStatus={setStatus}
              />
            ) : null}
          </div>
        </main>
        {status ? (
          <p
            role="status"
            className="text-foreground fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border bg-card px-4 py-2 text-xs shadow-lg"
          >
            {status}
          </p>
        ) : null}
        <AuthDialog />
      </div>
    </TooltipProvider>
  )
}