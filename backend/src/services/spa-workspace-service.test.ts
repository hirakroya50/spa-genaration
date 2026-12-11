import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

import { createInstance, deleteInstance, getDraft, saveDraft } from './config-service.ts'
import {
  spaConfigPath,
  spaWorkspaceDir,
  spaWorkspaceRelativePath,
} from './spa-workspace-service.ts'

test('createInstance copies React source, package.json, and site JSON', () => {
  const instance = createInstance('safi-root', 'lotus-website')
  try {
    const spaDir = spaWorkspaceDir(instance.id)
    assert.equal(fs.existsSync(path.join(spaDir, 'package.json')), true)
    assert.equal(fs.existsSync(path.join(spaDir, 'src', 'App.tsx')), true)
    assert.equal(fs.existsSync(path.join(spaDir, 'src', 'main.tsx')), true)
    assert.equal(fs.existsSync(path.join(spaDir, 'vite.config.ts')), true)
    assert.equal(fs.existsSync(path.join(spaDir, 'node_modules')), false)
    assert.equal(instance.spaPath, spaWorkspaceRelativePath(instance.id))

    const pkg = JSON.parse(fs.readFileSync(path.join(spaDir, 'package.json'), 'utf8')) as {
      name: string
    }
    assert.equal(typeof pkg.name, 'string')

    const vite = fs.readFileSync(path.join(spaDir, 'vite.config.ts'), 'utf8')
    assert.match(vite, /'examples'/)
    assert.doesNotMatch(vite, /'\.\.\/examples'/)

    const main = fs.readFileSync(path.join(spaDir, 'src', 'main.tsx'), 'utf8')
    assert.match(main, /\|\| 'site'/)

    const site = JSON.parse(fs.readFileSync(spaConfigPath(instance.id), 'utf8')) as {
      displayName: string
    }
    const draft = getDraft(instance.id) as { displayName: string }
    assert.equal(site.displayName, draft.displayName)
  } finally {
    deleteInstance(instance.id)
    assert.equal(fs.existsSync(spaWorkspaceDir(instance.id)), false)
  }
})

test('saveDraft updates examples/site.json without recopying source', () => {
  const instance = createInstance('safi-root', 'lotus-website')
  try {
    const spaDir = spaWorkspaceDir(instance.id)
    const marker = path.join(spaDir, 'src', 'custom-marker.txt')
    fs.writeFileSync(marker, 'keep-me', 'utf8')

    const draft = JSON.parse(fs.readFileSync(spaConfigPath(instance.id), 'utf8')) as Record<
      string,
      unknown
    >
    draft.name = 'Updated Cafe Name'
    if (draft.landing && typeof draft.landing === 'object') {
      ;(draft.landing as Record<string, unknown>).headline = 'Updated Cafe Name'
    }
    saveDraft(instance.id, draft)

    const site = JSON.parse(fs.readFileSync(spaConfigPath(instance.id), 'utf8')) as {
      name: string
    }
    assert.equal(site.name, 'Updated Cafe Name')
    assert.equal(fs.readFileSync(marker, 'utf8'), 'keep-me')
  } finally {
    deleteInstance(instance.id)
  }
})
