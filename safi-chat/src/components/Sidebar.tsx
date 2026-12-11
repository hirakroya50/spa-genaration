import { LogOutIcon, PlusIcon, SearchIcon, SparklesIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { InstanceSummary } from '@/lib/types'

function formatProjectTime(iso: string): string {
  const date = new Date(iso)
  const diffMs = Date.now() - date.getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
  }
  return local.slice(0, 2).toUpperCase() || '?'
}

function BrandMark({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="bg-sidebar-primary text-sidebar-primary-foreground flex size-9 items-center justify-center rounded-sm font-serif text-base font-semibold shadow-[3px_3px_0_oklch(0.48_0.14_42)]">
        S
      </span>
      {!compact ? (
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight">SAFI Studio</p>
          <p className="text-muted-foreground text-[11px]">Websites for US small business</p>
        </div>
      ) : null}
    </div>
  )
}

export function Sidebar({
  instances,
  activeId,
  isNewChat,
  userEmail,
  onNewChat,
  onOpen,
  onSignOut,
}: {
  instances: InstanceSummary[]
  activeId: string | null
  isNewChat: boolean
  userEmail?: string
  onNewChat: () => void
  onOpen: (id: string) => void
  onSignOut: () => void
}) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return instances
    return instances.filter((item) =>
      (item.displayName || item.id).toLowerCase().includes(needle),
    )
  }, [instances, query])

  return (
    <aside className="builder-sidebar flex w-[17rem] shrink-0 flex-col border-r">
      <div className="flex items-center justify-between px-4 py-4">
        <BrandMark />
      </div>

      <div className="px-3 pb-3">
        <Button
          className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 w-full justify-start gap-2 shadow-sm"
          variant={isNewChat && !activeId ? 'default' : 'outline'}
          onClick={onNewChat}
        >
          <PlusIcon className="size-4" />
          New project
        </Button>
      </div>

      {instances.length > 0 ? (
        <div className="relative px-3 pb-2">
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2" />
          <Input
            className="bg-background/80 h-9 ps-8 text-sm"
            placeholder="Search projects"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-auto px-2 py-1">
        {filtered.length === 0 ? (
          <div className="text-muted-foreground mx-2 mt-6 rounded-sm border border-dashed px-4 py-8 text-center">
            <SparklesIcon className="text-primary/60 mx-auto size-8" aria-hidden />
            <p className="mt-3 text-sm font-medium text-foreground">No projects yet</p>
            <p className="mt-1 text-xs leading-relaxed">
              Start a new project and describe your business once—we&apos;ll generate your first draft.
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpen(item.id)}
              className={cn(
                'hover:bg-sidebar-accent/80 rounded-sm border border-transparent px-3 py-2.5 text-left text-sm transition-colors',
                activeId === item.id && 'bg-sidebar-accent ring-primary/15 shadow-sm ring-1',
              )}
            >
              <span className="line-clamp-1 font-medium">{item.displayName || item.id}</span>
              <span className="text-muted-foreground mt-0.5 block text-[11px]">
                Updated {formatProjectTime(item.updatedAt)}
              </span>
            </button>
          ))
        )}
      </div>

      <div className="border-t px-3 py-3">
        {userEmail ? (
          <div className="flex items-center gap-2">
            <Avatar className="size-9">
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                {initialsFromEmail(userEmail)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{userEmail}</p>
              <p className="text-muted-foreground text-[10px]">Workspace owner</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground shrink-0"
              onClick={onSignOut}
              aria-label="Sign out"
            >
              <LogOutIcon className="size-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </aside>
  )
}