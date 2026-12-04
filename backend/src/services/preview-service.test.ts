import assert from 'node:assert/strict'
import { test } from 'node:test'

import { checkPreviewHealth, probeOrigin } from './preview-service.ts'
import { getTemplate } from './template-registry.ts'

test('probeOrigin is false when nothing listens', async () => {
  const ok = await probeOrigin('http://127.0.0.1:9')
  assert.equal(ok, false)
})

test('checkPreviewHealth includes a template npm run hint', async () => {
  const template = getTemplate('kolkata-coffee')
  assert.ok(template)
  const health = await checkPreviewHealth(template)
  assert.equal(health.origin, 'http://localhost:5183')
  assert.match(health.devHint, /kolkata-coffee-temp\/template/)
  assert.match(health.devHint, /npm run dev/)
})
