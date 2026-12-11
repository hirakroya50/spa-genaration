import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'

import { getTemplate } from './template-registry.ts'
import { migrateLegacyPalette } from './palette-migration.ts'
import { validateConfig } from './validation.ts'

test('migrateLegacyPalette maps background to primary and old primary to secondary', () => {
  const migrated = migrateLegacyPalette({
    appId: 'demo',
    displayName: 'Demo',
    subtitle: 'Tag',
    palette: { primary: '#F15A24', background: '#FFF6EE' },
  }) as { palette: { primary: string; secondary: string; tertiary: string } }

  assert.equal(migrated.palette.primary, '#FFF6EE')
  assert.equal(migrated.palette.secondary, '#F15A24')
  assert.equal(migrated.palette.tertiary, '#2a241c')
})

test('lotus-website seed validates after palette migration', () => {
  const template = getTemplate('safi-root')
  assert.ok(template)
  const seed = JSON.parse(
    fs.readFileSync(
      new URL('../../../safi-root-template/examples/lotus-website.json', import.meta.url),
      'utf8',
    ),
  )
  const result = validateConfig(template, seed)
  assert.equal(result.valid, true, result.errors.join('; '))
})