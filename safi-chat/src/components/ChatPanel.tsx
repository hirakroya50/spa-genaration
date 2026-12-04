import {
  AssistantRuntimeProvider,
  type ChatModelAdapter,
  type ChatModelRunOptions,
  type ThreadMessage,
  type ThreadMessageLike,
  useLocalRuntime,
} from '@assistant-ui/react'
import { useMemo, useRef } from 'react'

import { BuilderWelcome } from '@/components/BuilderWelcome'
import { ChatHistorySkeleton } from '@/components/ChatHistorySkeleton'
import { Thread } from '@/components/assistant-ui/elements/thread.aui'
import { sendChat } from '@/lib/api'
import type { ChatTurn, InstanceSummary } from '@/lib/types'

function turnText(message: ThreadMessage): string {
  return message.content
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('\n')
    .trim()
}

function toHistory(messages: readonly ThreadMessage[]): ChatTurn[] {
  return messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({
      role: message.role as 'user' | 'assistant',
      content: turnText(message),
    }))
    .filter((turn) => turn.content.length > 0)
}

function toThreadMessages(turns: ChatTurn[]): ThreadMessageLike[] {
  return turns.map((turn, index) => ({
    id: `history-${index}`,
    role: turn.role,
    content: [{ type: 'text', text: turn.content }],
    ...(turn.role === 'assistant'
      ? { status: { type: 'complete' as const, reason: 'stop' as const } }
      : {}),
  }))
}

function BuilderChatRuntime({
  instanceId,
  initialMessages,
  isNewChat,
  onInstance,
  onStatus,
}: {
  instanceId: string | null
  initialMessages: ChatTurn[]
  isNewChat: boolean
  onInstance: (instance: InstanceSummary, created: boolean) => void
  onStatus: (text: string) => void
}) {
  const instanceRef = useRef(instanceId)
  instanceRef.current = instanceId

  const adapter = useMemo<ChatModelAdapter>(
    () => ({
      async *run(options: ChatModelRunOptions) {
        const userMessage = [...options.messages].reverse().find((message) => message.role === 'user')
        if (!userMessage) return
        const message = turnText(userMessage)
        const prior = options.messages.slice(0, options.messages.indexOf(userMessage))
        const history = toHistory(prior)
        onStatus('Thinking…')
        try {
          const result = await sendChat({
            message,
            history,
            instanceId: instanceRef.current ?? undefined,
            signal: options.abortSignal,
          })
          if (result.instance) {
            onInstance(result.instance, Boolean(result.created))
          }
          onStatus(result.configUpdated ? 'Preview updated' : '')
          yield {
            content: [{ type: 'text', text: result.reply || '(no reply)' }],
            status: { type: 'complete', reason: 'stop' },
          }
        } catch (error) {
          onStatus('Chat failed')
          throw error
        }
      },
    }),
    [onInstance, onStatus],
  )

  const runtime = useLocalRuntime(adapter, {
    initialMessages: toThreadMessages(initialMessages),
  })

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <Thread
          components={isNewChat ? { Welcome: BuilderWelcome } : undefined}
        />
      </div>
    </AssistantRuntimeProvider>
  )
}

export function ChatPanel(props: {
  instanceId: string | null
  initialMessages: ChatTurn[]
  historyLoading?: boolean
  threadEpoch?: number
  onInstance: (instance: InstanceSummary, created: boolean) => void
  onStatus: (text: string) => void
}) {
  const isNewChat = !props.instanceId && props.initialMessages.length === 0
  const waitingForHistory = Boolean(props.instanceId && props.historyLoading)

  return (
    <div
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col"
      data-new-chat={isNewChat ? 'true' : undefined}
    >
      {waitingForHistory ? (
        <ChatHistorySkeleton />
      ) : (
        <BuilderChatRuntime
          key={`${props.instanceId ?? 'new'}-${props.threadEpoch ?? 0}`}
          isNewChat={isNewChat}
          instanceId={props.instanceId}
          initialMessages={props.initialMessages}
          onInstance={props.onInstance}
          onStatus={props.onStatus}
        />
      )}
    </div>
  )
}