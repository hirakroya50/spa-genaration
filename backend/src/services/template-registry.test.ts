import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isGeneratedInstanceSlug, listTemplates } from './template-registry.ts'

test('generated instance slugs match inst- plus hex', () => {
  assert.equal(isGeneratedInstanceSlug('inst-18808001020b'), true)
  assert.equal(isGeneratedInstanceSlug('coffee'), false)
  assert.equal(isGeneratedInstanceSlug('lotus-cafe'), false)
})

test('listTemplates omits generated instance json from seed examples', () => {
  const safi = listTemplates().find((item) => item.id === 'safi-root')
  assert.ok(safi)
  assert.ok(safi.examples.includes('lotus-website'))
  assert.ok(!safi.examples.some((slug) => isGeneratedInstanceSlug(slug)))
})
