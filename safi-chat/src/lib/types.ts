export interface InstanceSummary {
  id: string
  previewUrl: string
  landingPreviewUrl?: string
  displayName?: string
  updatedAt: string
  templateId: string
  spaPath?: string
  github?: {
    owner: string
    repo: string
    branch: string
    htmlUrl: string
  }
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatApiResult {
  reply: string
  configUpdated: boolean
  created: boolean
  instance?: InstanceSummary
}

export interface AuthConfigResponse {
  authRequired: boolean
  configured: boolean
  supabaseUrl?: string
  supabaseAnonKey?: string
}