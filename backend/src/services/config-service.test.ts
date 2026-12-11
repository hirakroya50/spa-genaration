import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'

import {
  assertInstanceAccess,
  clearMessages,
  createInstance,
  createInstanceFromConfig,
  deleteInstance,
  getDraft,
  getInstance,
  getMessages,
  listInstances,
  saveDraft,
  saveMessages,
} from './config-service.ts'
import { exampleFilePath, getTemplate } from './template-registry.ts'

test('createInstance copies seed into workspace and preview examples', () => {
  const instance = createInstance('safi-root', 'lotus-website')
  try {
    assert.match(instance.id, /^inst-[a-z0-9]+$/)
    const draft = getDraft(instance.id) as { name?: string; links?: { orderingApp?: string } }
    const seed = JSON.parse(
      fs.readFileSync(
        new URL('../../../safi-root-template/examples/lotus-website.json', import.meta.url),
        'utf8',
      ),
    ) as { name: string }
    assert.equal(draft.name, seed.name)
    assert.ok(draft.links?.orderingApp?.includes(instance.id))
    const template = getTemplate('safi-root')
    assert.ok(template)
    assert.equal(fs.existsSync(exampleFilePath(template, instance.id)), true)
  } finally {
    deleteInstance(instance.id)
    const template = getTemplate('safi-root')
    if (template) {
      assert.equal(fs.existsSync(exampleFilePath(template, instance.id)), false)
    }
  }
})

test('saveDraft rejects invalid configuration', () => {
  const instance = createInstance('safi-root', 'lotus-website')
  try {
    assert.throws(() => saveDraft(instance.id, { name: 1 }), /invalid|must/i)
    const draft = getDraft(instance.id) as { name: string }
    assert.equal(typeof draft.name, 'string')
  } finally {
    deleteInstance(instance.id)
  }
})

test('invalid instance ids are rejected', () => {
  assert.throws(() => getInstance('../etc'), /Invalid instance ID/)
})

test('unknown template cannot create an instance', () => {
  assert.throws(() => createInstance('not-a-template'), /Unknown template/)
})

test('createInstanceFromConfig saves generated JSON without a seed file', () => {
  const seed = JSON.parse(
    fs.readFileSync(
      new URL('../../../safi-root-template/examples/lotus-website.json', import.meta.url),
      'utf8',
    ),
  ) as { name: string }
  const lotus = seed as { landing: { headline: string } & Record<string, unknown> }
  const config = {
    ...seed,
    name: 'Generated Bakery Site',
    landing: { ...lotus.landing, headline: 'Generated Bakery' },
  }
  const instance = createInstanceFromConfig('safi-root', config)
  try {
    assert.equal(instance.seedExample, 'generated')
    assert.equal(instance.displayName, 'Generated Bakery')
    const draft = getDraft(instance.id) as { name: string }
    assert.equal(draft.name, 'Generated Bakery Site')
  } finally {
    deleteInstance(instance.id)
  }
})

test('createInstanceFromConfig rejects invalid JSON', () => {
  assert.throws(() => createInstanceFromConfig('safi-root', { name: 'Nope' }), /required|must/i)
})

test('clearMessages empties stored chat turns', () => {
  const instance = createInstance('safi-root', 'lotus-website')
  try {
    saveMessages(instance.id, [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi' },
    ])
    clearMessages(instance.id)
    assert.deepEqual(getMessages(instance.id), [])
  } finally {
    deleteInstance(instance.id)
  }
})

test('legacy instances without owner appear in list and claim on first access', () => {
  const instance = createInstance('safi-root', 'lotus-website')
  try {
    assert.equal(listInstances('user-a').some((row) => row.id === instance.id), true)
    assertInstanceAccess(instance.id, 'user-a')
    assert.equal(getInstance(instance.id)?.ownerId, 'user-a')
    assert.equal(listInstances('user-b').some((row) => row.id === instance.id), false)
  } finally {
    deleteInstance(instance.id)
  }
})
