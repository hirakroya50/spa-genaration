import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'

import { backendRoot } from './lib/paths.ts'
import { optionalAuth, requireAuth, type AuthedRequest } from './middleware/auth.ts'
import { getAuthPublicConfig } from './services/auth-service.ts'
import { createUserWithoutEmailVerification } from './services/auth-signup-service.ts'
import { chatBuilder, chatEditInstance } from './services/ai-service.ts'
import {
  assertInstanceAccess,
  clearMessages,
  createInstance,
  deleteInstance,
  ensureInstanceSpa,
  getDraft,
  getInstance,
  getMessages,
  listInstances,
  resyncPreview,
  saveDraft,
} from './services/config-service.ts'
import { publishInstanceToGithub } from './services/git-publish-service.ts'
import { checkPreviewHealth } from './services/preview-service.ts'
import { DEFAULT_TEMPLATE_ID, getTemplate, listTemplates } from './services/template-registry.ts'

dotenv.config({ path: path.join(backendRoot, '.env') })

const app = express()
const port = Number(process.env.PORT ?? 3000)

app.use(cors())
app.use(express.json({ limit: '256kb' }))
app.use(optionalAuth)

const chatRoot = path.resolve(backendRoot, '../safi-chat')
const chatDist = path.join(chatRoot, 'dist')
const publicDir = fs.existsSync(path.join(chatDist, 'index.html')) ? chatDist : chatRoot
app.use(express.static(publicDir))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/auth/config', (_req, res) => {
  res.json(getAuthPublicConfig())
})

app.post('/api/auth/signup', async (req, res) => {
  const body = req.body
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  const email = typeof record.email === 'string' ? record.email : ''
  const password = typeof record.password === 'string' ? record.password : ''
  const userMetadata =
    record.userMetadata && typeof record.userMetadata === 'object'
      ? (record.userMetadata as Record<string, unknown>)
      : undefined

  const result = await createUserWithoutEmailVerification({
    email,
    password,
    ...(userMetadata ? { userMetadata } : {}),
  })
  if (!result.ok) {
    res.status(result.status).json({ error: result.error })
    return
  }
  res.status(204).end()
})

app.get('/api/templates', (_req, res) => {
  res.json({ templates: listTemplates().filter((item) => item.id === DEFAULT_TEMPLATE_ID) })
})

app.get('/api/preview-status', async (req, res) => {
  try {
    const templateId = String(req.query.templateId ?? '')
    const template = getTemplate(templateId)
    if (!template) {
      res.status(400).json({ error: 'Unknown template' })
      return
    }
    const health = await checkPreviewHealth(template)
    res.json(health)
  } catch (error) {
    sendError(res, error)
  }
})

app.get('/api/instances', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    instances: listInstances(req.userId).filter((item) => item.templateId === DEFAULT_TEMPLATE_ID),
  })
})

app.post('/api/instances', requireAuth, (req: AuthedRequest, res) => {
  try {
    const templateId = String(req.body?.templateId ?? '')
    const seedExample =
      typeof req.body?.seedExample === 'string' ? req.body.seedExample : undefined
    const instance = createInstance(templateId, seedExample, req.userId)
    res.status(201).json({ instance })
  } catch (error) {
    sendError(res, error)
  }
})

app.get('/api/instances/:instanceId', requireAuth, (req: AuthedRequest, res) => {
  const instanceId = instanceParam(req.params.instanceId)
  const instance = getInstance(instanceId)
  if (!instance) {
    res.status(404).json({ error: 'Instance not found' })
    return
  }
  try {
    assertInstanceAccess(instance.id, req.userId)
    const withSpa = ensureInstanceSpa(instance.id)
    res.json({ instance: withSpa, messages: getMessages(instance.id) })
  } catch (error) {
    sendError(res, error)
  }
})

app.get('/api/instances/:instanceId/config', requireAuth, (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    assertInstanceAccess(instanceId, req.userId)
    const config = getDraft(instanceId)
    res.json({ config })
  } catch (error) {
    if (error instanceof Error && error.message === 'Instance not found') {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    sendError(res, error)
  }
})

app.put('/api/instances/:instanceId/config', requireAuth, (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    assertInstanceAccess(instanceId, req.userId)
    const instance = saveDraft(instanceId, req.body)
    res.json({ instance })
  } catch (error) {
    sendError(res, error, 400)
  }
})

app.get('/api/instances/:instanceId/preview-status', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
  const instance = getInstance(instanceId)
    if (!instance) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    assertInstanceAccess(instance.id, req.userId)
    const template = getTemplate(instance.templateId)
    if (!template) {
      res.status(400).json({ error: 'Unknown template' })
      return
    }
    const health = await checkPreviewHealth(template, instance.id)
    res.json(health)
  } catch (error) {
    sendError(res, error)
  }
})

app.post('/api/instances/:instanceId/git-push', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    const existing = getInstance(instanceId)
    if (!existing) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    assertInstanceAccess(existing.id, req.userId)
    const result = await publishInstanceToGithub(instanceId)
    res.json(result)
  } catch (error) {
    sendError(res, error)
  }
})

app.post('/api/instances/:instanceId/preview-sync', requireAuth, (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    assertInstanceAccess(instanceId, req.userId)
    const instance = resyncPreview(instanceId)
    res.json({ instance })
  } catch (error) {
    sendError(res, error)
  }
})

app.delete('/api/instances/:instanceId', requireAuth, (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    assertInstanceAccess(instanceId, req.userId)
    deleteInstance(instanceId)
    res.status(204).end()
  } catch (error) {
    sendError(res, error)
  }
})

app.delete('/api/instances/:instanceId/messages', requireAuth, (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    assertInstanceAccess(instanceId, req.userId)
    if (!getInstance(instanceId)) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    clearMessages(instanceId)
    res.status(204).end()
  } catch (error) {
    sendError(res, error)
  }
})

app.post('/api/chat', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const message = String(req.body?.message ?? '').trim()
    if (!message) {
      res.status(400).json({ error: 'message is required' })
      return
    }
    const instanceId =
      typeof req.body?.instanceId === 'string' && req.body.instanceId.trim()
        ? String(req.body.instanceId)
        : undefined
    if (instanceId) {
      const existing = getInstance(instanceId)
      if (!existing) {
        res.status(404).json({ error: 'Instance not found' })
        return
      }
      assertInstanceAccess(instanceId, req.userId)
    }
    const history = Array.isArray(req.body?.history) ? req.body.history : []
    const result = await chatBuilder(message, history, instanceId, req.userId)
    res.json(result)
  } catch (error) {
    sendError(res, error, 500)
  }
})

app.post('/api/instances/:instanceId/chat', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const instanceId = instanceParam(req.params.instanceId)
    const message = String(req.body?.message ?? '').trim()
    if (!message) {
      res.status(400).json({ error: 'message is required' })
      return
    }
    if (!getInstance(instanceId)) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    assertInstanceAccess(instanceId, req.userId)
    const history = Array.isArray(req.body?.history) ? req.body.history : []
    const result = await chatEditInstance(instanceId, message, history, req.userId)
    res.json(result)
  } catch (error) {
    sendError(res, error, 500)
  }
})

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    next()
    return
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next()
    return
  }
  const indexHtml = path.join(publicDir, 'index.html')
  if (fs.existsSync(indexHtml)) {
    res.sendFile(indexHtml)
    return
  }
  next()
})

function instanceParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return String(value[0] ?? '')
  return String(value ?? '')
}

function sendError(res: express.Response, error: unknown, fallbackStatus = 400): void {
  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: number }).status === 'number'
      ? (error as { status: number }).status
      : fallbackStatus
  let message = error instanceof Error ? error.message : 'Request failed'
  if (/api key/i.test(message)) {
    message = 'The AI provider rejected the API key. Check backend/.env.'
  }
  const token = process.env.GITHUB_TOKEN?.trim()
  if (token) message = message.split(token).join('[redacted]')
  message = message.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
  res.status(status).json({ error: message })
}

function publicHostForLogs(): string {
  const fromEnv = process.env.PUBLIC_HOST?.trim() || process.env.PREVIEW_HOST?.trim()
  return fromEnv || 'localhost'
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const host = publicHostForLogs()
  app.listen(port, () => {
    console.log(`SPA builder API on http://${host}:${port}`)
    console.log(`Chat UI at http://${host}:${port}/`)
  })
}

export { app }