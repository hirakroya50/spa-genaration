import { Skeleton } from '@/components/ui/skeleton'

export function ChatHistorySkeleton() {
  return (
    <div
      role="status"
      className="flex flex-1 flex-col gap-6 px-4 py-6"
      aria-label="Loading conversation"
    >
      <Skeleton className="ml-auto h-9 w-2/5 max-w-xs rounded-xl" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-11/12 max-w-lg" />
        <Skeleton className="h-4 w-4/5 max-w-md" />
        <Skeleton className="h-4 w-3/5 max-w-sm" />
      </div>
    </div>
  )
}