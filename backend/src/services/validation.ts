import fs from 'node:fs'

import Ajv from 'ajv'
import type { ErrorObject } from 'ajv'
import addFormats from 'ajv-formats'

import { migrateLegacyPalette } from './palette-migration.ts'
import type { TemplateDefinition } from './template-registry.ts'

const ajv = new Ajv({ allErrors: true, strict: false })
addFormats(ajv)

const compilers = new Map<string, ReturnType<typeof ajv.compile>>()

function compilerFor(template: TemplateDefinition) {
  let compile = compilers.get(template.id)
  if (!compile) {
    const schema = JSON.parse(fs.readFileSync(template.schemaPath, 'utf8'))
    compile = ajv.compile(schema)
    compilers.set(template.id, compile)
  }
  return compile
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
}

export function normalizeConfigForSchema(data: unknown): unknown {
  return migrateLegacyPalette(data)
}

export function validateConfig(template: TemplateDefinition, data: unknown): ValidationResult {
  const validate = compilerFor(template)
  const prepared = normalizeConfigForSchema(data)
  const valid = validate(prepared)
  if (valid) {
    return { valid: true, errors: [] }
  }
  const errors = (validate.errors ?? []).map((err: ErrorObject) => {
    const instancePath = err.instancePath || '/'
    return `${instancePath} ${err.message ?? 'invalid'}`.trim()
  })
  return { valid: false, errors }
}