import { Loader2Icon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { AuthDialog } from '@/components/AuthDialog'
import { ChatPanel } from '@/components/ChatPanel'
import { LandingPage } from '@/components/LandingPage'
import { PreviewPane } from '@/components/PreviewPane'
import { ProjectActions } from '@/components/ProjectActions'
import { Sidebar } from '@/components/Sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAuth } from '@/lib/auth'
import { clearChatHistory, deleteProject, listInstances, loadInstance } from '@/lib/api'
import type { ChatTurn, InstanceSummary } from '@/lib/types'

export default function App() {
  const { ready, authRequired, session, openAuth, signOut } = useAuth()
  const [instances, setInstances] = useState<InstanceSummary[]>([])
  const [current, setCurrent] = useState<InstanceSummary | null>(null)
  const [messages, setMessages] = useState<ChatTurn[]>([])
  const [previewOpen, setPreviewOpen] = useState(true)
  const [status, setStatus] = useState('')
  const [routeId, setRouteId] = useState<string | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [threadEpoch, setThreadEpoch] = useState(0)
  const loadSeq = useRef(0)

  const refreshInstances = useCallback(async () => {
    if (!session) {
      setInstances([])
      return
    }
    const rows = await listInstances()
    setInstances(rows)
  }, [session])

  const openInstance = useCallback(async (instanceId: string) => {
    const seq = ++loadSeq.current
    setHistoryLoading(true)
    setMessages([])
    try {
      const data = await loadInstance(instanceId)
      if (seq !== loadSeq.current) return
      setCurrent(data.instance)
      setMessages(data.messages)
      setThreadEpoch((value) => value + 1)
      setPreviewOpen(true)
      setRouteId(instanceId)
      history.replaceState(null, '', `#/i/${instanceId}`)
    } finally {
      if (seq === loadSeq.current) setHistoryLoading(false)
    }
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
      }
      refreshInstances().catch(() => {})
    },
    [refreshInstances],
  )

  const handleClearChat = useCallback(async () => {
    if (!current) return
    await clearChatHistory(current.id)
    setMessages([])
    setThreadEpoch((value) => value + 1)
    setStatus('Chat history cleared')
  }, [current])

  const handleDeleteProject = useCallback(async () => {
    if (!current) return
    const id = current.id
    await deleteProject(id)
    startNewChat()
    await refreshInstances()
    setStatus('Project deleted')
  }, [current, refreshInstances, startNewChat])

  if (!ready) {
    return (
      <div className="builder-boot flex h-screen flex-col items-center justify-center gap-4">
        <span className="flex size-12 items-center justify-center rounded-sm bg-[oklch(0.68_0.14_55)] font-serif text-xl font-semibold text-[oklch(0.2_0.04_255)] shadow-[4px_4px_0_oklch(0.48_0.14_42)]">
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
                <div className="flex shrink-0 items-center gap-1">
                  <ProjectActions
                    onClearChat={handleClearChat}
                    onDeleteProject={handleDeleteProject}
                  />
                  <button
                    type="button"
                    className="rounded-sm border-2 border-foreground bg-card px-3 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors hover:bg-accent"
                    onClick={() => setPreviewOpen((value) => !value)}
                  >
                    {previewOpen ? 'Hide preview' : 'Show preview'}
                  </button>
                </div>
              ) : null}
            </header>
          ) : null}
          <div
            className={
              current && previewOpen
                ? 'grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2 [&>*]:min-h-0'
                : 'min-h-0 flex-1'
            }
          >
            <section className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
              <ChatPanel
                instanceId={current?.id ?? null}
                initialMessages={messages}
                historyLoading={historyLoading}
                threadEpoch={threadEpoch}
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
            className="text-foreground fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-sm border-2 border-foreground bg-card px-4 py-2 text-xs font-medium shadow-[4px_4px_0_oklch(0.48_0.14_42)]"
          >
            {status}
          </p>
        ) : null}
        <AuthDialog />
      </div>
    </TooltipProvider>
  )
}