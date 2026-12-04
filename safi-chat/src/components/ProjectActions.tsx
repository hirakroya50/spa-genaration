import { MoreHorizontalIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type ConfirmAction = 'clear-chat' | 'delete-project' | null

export function ProjectActions({
  onClearChat,
  onDeleteProject,
}: {
  onClearChat: () => Promise<void>
  onDeleteProject: () => Promise<void>
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmAction>(null)
  const [pending, setPending] = useState(false)

  const close = () => {
    setConfirm(null)
    setMenuOpen(false)
  }

  const run = async (action: ConfirmAction) => {
    if (!action) return
    setPending(true)
    try {
      if (action === 'clear-chat') await onClearChat()
      else await onDeleteProject()
      close()
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <div className="relative">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground h-8 gap-1.5 px-2"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <MoreHorizontalIcon className="size-4" />
          Project
        </Button>
        {menuOpen ? (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 cursor-default"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            />
            <div
              role="menu"
              className="bg-card absolute top-full right-0 z-50 mt-1 min-w-[11rem] rounded-lg border py-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                className="hover:bg-muted w-full px-3 py-2 text-left text-xs"
                onClick={() => {
                  setMenuOpen(false)
                  setConfirm('clear-chat')
                }}
              >
                Clear chat history
              </button>
              <button
                type="button"
                role="menuitem"
                className="text-destructive hover:bg-destructive/10 w-full px-3 py-2 text-left text-xs"
                onClick={() => {
                  setMenuOpen(false)
                  setConfirm('delete-project')
                }}
              >
                Delete project
              </button>
            </div>
          </>
        ) : null}
      </div>

      <Dialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {confirm === 'delete-project' ? 'Delete this project?' : 'Clear chat history?'}
            </DialogTitle>
            <DialogDescription>
              {confirm === 'delete-project'
                ? 'This removes the project, preview files, and chat from your workspace. This cannot be undone.'
                : 'This removes the conversation in the sidebar but keeps your site preview and draft.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setConfirm(null)} disabled={pending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={confirm === 'delete-project' ? 'destructive' : 'default'}
              disabled={pending}
              onClick={() => void run(confirm)}
            >
              <Trash2Icon className="size-3.5" />
              {confirm === 'delete-project' ? 'Delete project' : 'Clear history'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}