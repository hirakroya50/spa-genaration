import { ExternalLinkIcon, RefreshCwIcon, UploadIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { gitPush, previewStatus } from '@/lib/api'
import type { InstanceSummary } from '@/lib/types'
import { useCallback, useEffect, useState } from 'react'

function parsePreviewUrl(raw: string): URL | null {
  try {
    return new URL(raw)
  } catch {
    return null
  }
}

function previewOpenHref(previewUrl: string): string {
  const parsed = parsePreviewUrl(previewUrl)
  return parsed?.href ?? previewUrl
}

function previewChromeLabel(previewUrl: string): string {
  const parsed = parsePreviewUrl(previewUrl)
  if (!parsed) return previewUrl
  const pathAndQuery = `${parsed.pathname}${parsed.search}`
  if (pathAndQuery === '/' && !parsed.search) {
    return parsed.href
  }
  return pathAndQuery.length > 1 ? pathAndQuery : parsed.href
}

export function PreviewPane({
  instance,
  open,
  onToggle,
  onInstance,
  onStatus,
}: {
  instance: InstanceSummary | null
  open: boolean
  onToggle: () => void
  onInstance: (instance: InstanceSummary) => void
  onStatus: (text: string) => void
}) {
  const [health, setHealth] = useState('')
  const [frameSrc, setFrameSrc] = useState('')
  const [pushing, setPushing] = useState(false)

  const reload = useCallback(async () => {
    if (!instance?.previewUrl || !open) {
      setFrameSrc('')
      return
    }
    try {
      const status = await previewStatus(instance.id)
      const primaryUrl = instance.landingPreviewUrl || instance.previewUrl
      const landingOk = status.landingOk ?? status.ok
      const spaOk = status.ok
      if (!landingOk && !spaOk) {
        const hint = [status.landingDevHint, status.devHint].filter(Boolean).join(' · ')
        setHealth(hint || 'Preview servers are not running.')
        setFrameSrc('')
        return
      }
      if (!landingOk && instance.landingPreviewUrl) {
        setHealth(status.landingDevHint || 'Start the Astro landing dev server.')
      } else if (!spaOk) {
        setHealth(status.devHint || 'Start the React template dev server for Order now.')
      } else {
        setHealth('')
      }
      const url = parsePreviewUrl(primaryUrl)
      if (!url) {
        setFrameSrc('')
        return
      }
      url.searchParams.set('_t', String(Date.now()))
      setFrameSrc(url.toString())
    } catch (error) {
      onStatus(error instanceof Error ? error.message : 'Could not check preview')
    }
  }, [instance, open, onStatus])

  useEffect(() => {
    void reload()
  }, [reload])

  if (!instance) return null

  const primaryPreview = instance.landingPreviewUrl || instance.previewUrl
  const previewHref = previewOpenHref(primaryPreview)
  const displayUrl = previewChromeLabel(primaryPreview)
  const openLinkTitle = health
    ? `Preview server is not running. ${health}`
    : 'Open preview in new tab'

  return (
    <aside className="preview-pane flex h-full min-h-0 min-w-0 flex-col border-l">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <p className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
            Live preview
          </p>
          <p className="truncate text-sm font-medium">{instance.displayName || 'Your site'}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          {instance.previewUrl ? (
            <Button type="button" variant="outline" size="sm" asChild>
              <a href={previewOpenHref(instance.previewUrl)} target="_blank" rel="noopener noreferrer">
                Ordering app
              </a>
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" onClick={() => void reload()}>
            <RefreshCwIcon className="size-3.5" />
            Reload
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onToggle}>
            {open ? 'Hide' : 'Show'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pushing}
            onClick={async () => {
              setPushing(true)
              onStatus('Pushing to GitHub…')
              try {
                const result = await gitPush(instance.id)
                onInstance(result.instance)
                onStatus('Pushed to GitHub')
              } catch (error) {
                onStatus(error instanceof Error ? error.message : 'Git push failed')
              } finally {
                setPushing(false)
              }
            }}
          >
            <UploadIcon className="size-3.5" />
            Push
          </Button>
        </div>
      </div>

      {instance.github?.htmlUrl ? (
        <p className="text-muted-foreground border-b px-4 py-2 text-[11px]">
          Repo: {instance.github.owner}/{instance.github.repo}
        </p>
      ) : null}

      {health ? (
        <p className="border-b border-amber-200/60 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {health}
        </p>
      ) : null}

      {open ? (
        <div className="flex min-h-0 flex-1 flex-col p-3">
          <div className="preview-frame flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border shadow-inner">
            <div className="preview-frame__chrome flex items-center gap-2 border-b px-3 py-2">
              <span className="size-2.5 rounded-full bg-red-400/90" aria-hidden />
              <span className="size-2.5 rounded-full bg-amber-400/90" aria-hidden />
              <span className="size-2.5 rounded-full bg-emerald-500/90" aria-hidden />
              <a
                href={frameSrc || previewHref}
                target="_blank"
                rel="noopener noreferrer"
                title={openLinkTitle}
                className="text-muted-foreground hover:text-foreground mx-auto flex max-w-[55%] items-center gap-1 truncate rounded-md bg-background/80 px-2 py-0.5 text-[10px] transition-colors"
              >
                {displayUrl}
                <ExternalLinkIcon className="size-3 shrink-0 opacity-60" aria-hidden />
              </a>
            </div>
            <iframe title="SPA preview" className="min-h-0 flex-1 border-0 bg-white" src={frameSrc} />
          </div>
        </div>
      ) : null}
    </aside>
  )
}