import assert from 'node:assert/strict'
import { test } from 'node:test'

import { userWantsImmediateBuild } from './ai-service.ts'

test('userWantsImmediateBuild matches explicit go-ahead phrases only', () => {
  assert.equal(userWantsImmediateBuild('Please build it now'), true)
  assert.equal(userWantsImmediateBuild('generate now'), true)
  assert.equal(userWantsImmediateBuild('Create a website for my bakery'), false)
  assert.equal(userWantsImmediateBuild('Build a website for Denver café'), false)
  assert.equal(userWantsImmediateBuild('I want to make a site for my shop'), false)
})