import path from 'node:path'
import { fileURLToPath } from 'node:url'

import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'

import { backendRoot } from './lib/paths.ts'
import { chatBuilder, chatEditInstance } from './services/ai-service.ts'
import {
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

const publicDir = path.resolve(backendRoot, '../safi-chat')
app.use(express.static(publicDir))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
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

app.get('/api/instances', (_req, res) => {
  res.json({
    instances: listInstances().filter((item) => item.templateId === DEFAULT_TEMPLATE_ID),
  })
})

app.post('/api/instances', (req, res) => {
  try {
    const templateId = String(req.body?.templateId ?? '')
    const seedExample =
      typeof req.body?.seedExample === 'string' ? req.body.seedExample : undefined
    const instance = createInstance(templateId, seedExample)
    res.status(201).json({ instance })
  } catch (error) {
    sendError(res, error)
  }
})

app.get('/api/instances/:instanceId', (req, res) => {
  const instance = getInstance(req.params.instanceId)
  if (!instance) {
    res.status(404).json({ error: 'Instance not found' })
    return
  }
  try {
    const withSpa = ensureInstanceSpa(instance.id)
    res.json({ instance: withSpa, messages: getMessages(instance.id) })
  } catch (error) {
    sendError(res, error)
  }
})

app.get('/api/instances/:instanceId/config', (req, res) => {
  try {
    const config = getDraft(req.params.instanceId)
    res.json({ config })
  } catch {
    res.status(404).json({ error: 'Instance not found' })
  }
})

app.put('/api/instances/:instanceId/config', (req, res) => {
  try {
    const instance = saveDraft(req.params.instanceId, req.body)
    res.json({ instance })
  } catch (error) {
    sendError(res, error, 400)
  }
})

app.get('/api/instances/:instanceId/preview-status', async (req, res) => {
  try {
    const instance = getInstance(req.params.instanceId)
    if (!instance) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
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

app.post('/api/instances/:instanceId/git-push', async (req, res) => {
  try {
    if (!getInstance(req.params.instanceId)) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    const result = await publishInstanceToGithub(req.params.instanceId)
    res.json(result)
  } catch (error) {
    sendError(res, error)
  }
})

app.post('/api/instances/:instanceId/preview-sync', (req, res) => {
  try {
    const instance = resyncPreview(req.params.instanceId)
    res.json({ instance })
  } catch (error) {
    sendError(res, error)
  }
})

app.delete('/api/instances/:instanceId', (req, res) => {
  try {
    deleteInstance(req.params.instanceId)
    res.status(204).end()
  } catch (error) {
    sendError(res, error)
  }
})

app.post('/api/chat', async (req, res) => {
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
    if (instanceId && !getInstance(instanceId)) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    const history = Array.isArray(req.body?.history) ? req.body.history : []
    const result = await chatBuilder(message, history, instanceId)
    res.json(result)
  } catch (error) {
    sendError(res, error, 500)
  }
})

app.post('/api/instances/:instanceId/chat', async (req, res) => {
  try {
    const message = String(req.body?.message ?? '').trim()
    if (!message) {
      res.status(400).json({ error: 'message is required' })
      return
    }
    if (!getInstance(req.params.instanceId)) {
      res.status(404).json({ error: 'Instance not found' })
      return
    }
    const history = Array.isArray(req.body?.history) ? req.body.history : []
    const result = await chatEditInstance(req.params.instanceId, message, history)
    res.json(result)
  } catch (error) {
    sendError(res, error, 500)
  }
})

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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(port, () => {
    console.log(`SPA builder API on http://localhost:${port}`)
    console.log(`Chat UI at http://localhost:${port}/`)
  })
}

export { app }