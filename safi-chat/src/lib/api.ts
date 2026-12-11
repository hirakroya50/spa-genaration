import type { AuthConfigResponse, ChatApiResult, ChatTurn, InstanceSummary } from './types'

let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  const response = await fetch('/api/auth/config')
  if (!response.ok) return { authRequired: false }
  return (await response.json()) as AuthConfigResponse
}

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const response = await fetch(path, { ...options, headers })
  if (response.status === 204) return {} as T
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error((body as { error?: string }).error || `Request failed (${response.status})`)
  }
  return body as T
}

export async function listInstances(): Promise<InstanceSummary[]> {
  const data = await api<{ instances: InstanceSummary[] }>('/api/instances')
  return data.instances
}

export async function loadInstance(instanceId: string): Promise<{
  instance: InstanceSummary
  messages: ChatTurn[]
}> {
  return api(`/api/instances/${instanceId}`)
}

export async function sendChat(input: {
  message: string
  history: ChatTurn[]
  instanceId?: string
  signal?: AbortSignal
}): Promise<ChatApiResult> {
  return api('/api/chat', {
    method: 'POST',
    signal: input.signal,
    body: JSON.stringify({
      message: input.message,
      history: input.history,
      instanceId: input.instanceId,
    }),
  })
}

export async function gitPush(instanceId: string): Promise<{ instance: InstanceSummary }> {
  return api(`/api/instances/${instanceId}/git-push`, { method: 'POST' })
}

export async function previewStatus(instanceId: string): Promise<{
  ok: boolean
  landingOk?: boolean
  devHint?: string
  landingDevHint?: string
}> {
  return api(`/api/instances/${instanceId}/preview-status`)
}

export async function clearChatHistory(instanceId: string): Promise<void> {
  await api(`/api/instances/${instanceId}/messages`, { method: 'DELETE' })
}

export async function deleteProject(instanceId: string): Promise<void> {
  await api(`/api/instances/${instanceId}`, { method: 'DELETE' })
}