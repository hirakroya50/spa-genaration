import fs from 'node:fs'

import OpenAI from 'openai'

import {
  createInstanceFromConfig,
  getDraft,
  getInstance,
  saveDraft,
  saveMessages,
  type ChatTurn,
  type InstanceRecord,
} from './config-service.ts'
import { DEFAULT_TEMPLATE_ID, getTemplate, type TemplateDefinition } from './template-registry.ts'

function configTool(name: 'create_spa_config' | 'update_spa_config', description: string) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['config'],
        properties: {
          config: {
            type: 'object',
            description: 'Complete instance configuration object',
          },
        },
      },
    },
  } as const satisfies OpenAI.Chat.Completions.ChatCompletionTool
}

const createTool = configTool(
  'create_spa_config',
  'Create the SPA by writing a complete valid configuration JSON. Call only after you understand the site well enough to fill the schema.',
)

const updateTool = configTool(
  'update_spa_config',
  'Replace the full SPA instance configuration JSON after applying the user request.',
)

function createClient(): OpenAI | null {
  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim()
  const apiKey = openaiKey || openRouterKey
  if (!apiKey) return null
  const explicit =
    process.env.OPENAI_BASE_URL?.trim() || process.env.OPENROUTER_BASE_URL?.trim()
  const baseURL = explicit || (!openaiKey && openRouterKey ? 'https://openrouter.ai/api/v1' : undefined)
  return new OpenAI({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
  })
}

function schemaText(template: TemplateDefinition): string {
  return fs.readFileSync(template.schemaPath, 'utf8')
}

function intakePrompt(template: TemplateDefinition): string {
  return `You help someone create a business site (Astro landing + ordering app) using the SAFI Site Template (${template.id}).
Talk like a calm product designer. Do not mention JSON, schemas, templates, or tools.

On a new conversation (no site exists yet):
- Gather requirements: business name, headline, what they sell, tone/colors, order form fields, and test payment amount if relevant. One or two questions at a time.
- Do not call create_spa_config on the first user message unless they explicitly ask to generate now.
- Only call create_spa_config when the brief is clear AND they confirmed or said to build now.

When you call create_spa_config, output a complete Site Template JSON that satisfies this JSON Schema:
${schemaText(template)}

Required shape highlights:
- schema_version "1.0.0", name, business (lowercase id), landing (headline, subheadline, sections, call_to_action), order (item, asks, payment with stripe test mode), consent, analytics, performance.
- branding.palette with primary (page background), secondary (buttons), tertiary (text).
- Never set links, API keys, or Stripe secrets.

Use payment.mode "test" only. amount_minor is cents (e.g. 100 = $1.00).
After creating, tell them the landing preview is ready and they can refine copy or colors.`
}

export function userWantsImmediateBuild(message: string): boolean {
  return /\b(generate now|build it now|build now|go ahead(?: and)? (?:generate|build)|just (?:generate|build)(?: it)?|create (?:the )?site now|skip questions)\b/i.test(
    message,
  )
}

function editPrompt(template: TemplateDefinition): string {
  return `You edit an existing business site for the SAFI Site Template (${template.id}).
Talk like a calm product designer. Do not mention JSON, schemas, or tools unless asked.
When the user wants a change, call update_spa_config with a complete replacement Site Template JSON that keeps fields they did not mention.
The config MUST satisfy this JSON Schema:
${schemaText(template)}
Never add links or secrets. Keep consent, analytics, and performance blocks valid.
Palette: branding.palette primary = page background, secondary = buttons, tertiary = body text.
If they are only chatting, answer without calling the tool.`
}

export interface ChatResult {
  reply: string
  configUpdated: boolean
  created: boolean
  instance?: InstanceRecord
  validationErrors?: string[]
}

function displayNameOf(config: unknown): string {
  if (typeof config === 'object' && config !== null && 'displayName' in config) {
    return String((config as { displayName: string }).displayName)
  }
  return 'the site'
}

function tryCreate(config: unknown, ownerId?: string): ChatResult {
  try {
    const instance = createInstanceFromConfig(DEFAULT_TEMPLATE_ID, config, ownerId)
    return {
      reply: `I put together ${displayNameOf(config)}. Open the preview, then tell me what to change.`,
      configUpdated: true,
      created: true,
      instance,
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Validation failed'
    return {
      reply: `Could not create the site: ${msg}`,
      configUpdated: false,
      created: false,
      validationErrors: [msg],
    }
  }
}

function trySave(instanceId: string, config: unknown): ChatResult {
  try {
    const instance = saveDraft(instanceId, config)
    return {
      reply: `Updated ${displayNameOf(config)}. The preview should refresh.`,
      configUpdated: true,
      created: false,
      instance,
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Validation failed'
    return {
      reply: `Could not save configuration: ${msg}`,
      configUpdated: false,
      created: false,
      validationErrors: [msg],
    }
  }
}

function looksLikeConfig(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    'displayName' in value &&
    'appId' in value
  )
}

function normalizeToolConfig(raw: unknown): { config?: unknown } | 'invalid' {
  if (typeof raw === 'string') {
    try {
      return normalizeToolConfig(JSON.parse(raw))
    } catch {
      return 'invalid'
    }
  }
  if (typeof raw !== 'object' || raw === null) return 'invalid'
  const record = raw as { config?: unknown }
  if (looksLikeConfig(record.config)) return { config: record.config }
  if (typeof record.config === 'string') {
    try {
      const nested = JSON.parse(record.config) as unknown
      if (looksLikeConfig(nested)) return { config: nested }
    } catch {
      return 'invalid'
    }
  }
  if (looksLikeConfig(record)) return { config: record }
  return { config: record.config }
}

function extractConfigCall(
  choice: OpenAI.Chat.Completions.ChatCompletionMessage,
  names: string[],
): { config?: unknown } | 'invalid' | null {
  const call = choice.tool_calls?.find(
    (item): item is OpenAI.Chat.Completions.ChatCompletionMessageFunctionToolCall =>
      item.type === 'function' && names.includes(item.function.name),
  )
  if (!call) return null
  try {
    return normalizeToolConfig(JSON.parse(call.function.arguments))
  } catch {
    return 'invalid'
  }
}

function modelName(): string {
  return (
    process.env.OPENAI_MODEL?.trim() ||
    process.env.OPENROUTER_MODEL?.trim() ||
    'gpt-4o-mini'
  )
}

function persistTurns(instanceId: string | undefined, history: ChatTurn[], message: string, reply: string) {
  if (!instanceId) return
  saveMessages(instanceId, [...history, { role: 'user', content: message }, { role: 'assistant', content: reply }])
}

export async function chatBuilder(
  message: string,
  history: ChatTurn[] = [],
  instanceId?: string,
  ownerId?: string,
): Promise<ChatResult> {
  const client = createClient()
  if (!client) {
    return {
      reply: 'AI editing is not configured. Set OPENAI_API_KEY or OPENROUTER_API_KEY in backend/.env.',
      configUpdated: false,
      created: false,
    }
  }

  const template = getTemplate(DEFAULT_TEMPLATE_ID)
  if (!template) {
    return { reply: 'SAFI Root template is not registered.', configUpdated: false, created: false }
  }

  const existing = instanceId ? getInstance(instanceId) : null
  if (instanceId && !existing) {
    return { reply: 'Instance not found.', configUpdated: false, created: false }
  }
  if (existing && ownerId && existing.ownerId && existing.ownerId !== ownerId) {
    return { reply: 'Instance not found.', configUpdated: false, created: false }
  }

  const tools = existing ? [updateTool] : [createTool]
  const toolNames = existing ? ['update_spa_config'] : ['create_spa_config']

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: existing ? editPrompt(template) : intakePrompt(template) },
  ]
  if (existing) {
    messages.push({
      role: 'user',
      content: `Current configuration JSON:\n${JSON.stringify(getDraft(existing.id), null, 2)}`,
    })
  }
  messages.push(
    ...history.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: 'user', content: message },
  )

  const applyParsed = (parsed: { config?: unknown }): ChatResult => {
    if (parsed.config === undefined) {
      return { reply: 'The model did not include a configuration.', configUpdated: false, created: false }
    }
    return existing ? trySave(existing.id, parsed.config) : tryCreate(parsed.config, ownerId)
  }

  const forceCreate = !existing && userWantsImmediateBuild(message)
  const completion = await client.chat.completions.create({
    model: modelName(),
    messages,
    tools,
    tool_choice: forceCreate ? { type: 'function', function: { name: 'create_spa_config' } } : 'auto',
  })

  const choice = completion.choices[0]
  if (!choice) {
    return { reply: 'No response from the model.', configUpdated: false, created: false }
  }

  const parsed = extractConfigCall(choice.message, toolNames)
  if (parsed === 'invalid') {
    return { reply: 'The model returned invalid JSON for the configuration.', configUpdated: false, created: false }
  }

  let result: ChatResult
  if (parsed) {
    result = applyParsed(parsed)
    if (result.configUpdated) {
      result.reply = choice.message.content?.trim() || result.reply
    } else {
      messages.push(choice.message)
      if (choice.message.tool_calls?.length) {
        for (const toolCall of choice.message.tool_calls) {
          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify({ ok: false, errors: result.validationErrors }),
          })
        }
      }
      messages.push({
        role: 'user',
        content: `Validation failed. Fix the config and call the tool again. Errors: ${result.validationErrors?.join('; ')}`,
      })
      const retry = await client.chat.completions.create({
        model: modelName(),
        messages,
        tools,
        tool_choice: 'auto',
      })
      const retryChoice = retry.choices[0]
      if (retryChoice) {
        const retryParsed = extractConfigCall(retryChoice.message, toolNames)
        if (retryParsed !== 'invalid' && retryParsed?.config !== undefined) {
          result = applyParsed(retryParsed)
          if (result.configUpdated) {
            result.reply = retryChoice.message.content?.trim() || result.reply
          }
        }
      }
    }
  } else {
    result = {
      reply: choice.message.content?.trim() || 'Done.',
      configUpdated: false,
      created: false,
      ...(existing ? { instance: existing } : {}),
    }
  }

  const savedId = result.instance?.id ?? existing?.id
  persistTurns(savedId, history, message, result.reply)
  return result
}

export async function chatEditInstance(
  instanceId: string,
  message: string,
  history: ChatTurn[] = [],
  ownerId?: string,
): Promise<ChatResult> {
  return chatBuilder(message, history, instanceId, ownerId)
}
