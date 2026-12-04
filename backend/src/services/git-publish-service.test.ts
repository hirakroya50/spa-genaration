import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  assertGithubReady,
  githubGitAuthArgs,
  githubRepoName,
  readGithubConfig,
} from './git-publish-service.ts'

test('githubRepoName slugs the display name and prefixes safi-', () => {
  assert.equal(githubRepoName('A Hearth & Rye', 'inst-abc'), 'safi-a-hearth-rye')
  assert.equal(githubRepoName('  ', 'inst-abc123'), 'safi-inst-abc123')
  assert.equal(githubRepoName('safi-already', 'inst-abc'), 'safi-already')
})

test('assertGithubReady explains missing token', () => {
  const previous = process.env.GITHUB_TOKEN
  delete process.env.GITHUB_TOKEN
  try {
    assert.throws(() => assertGithubReady(readGithubConfig()), /GITHUB_TOKEN/)
  } finally {
    if (previous === undefined) delete process.env.GITHUB_TOKEN
    else process.env.GITHUB_TOKEN = previous
  }
})

test('githubGitAuthArgs uses host-specific basic auth and disables credential helpers', () => {
  const args = githubGitAuthArgs('secret-token')
  assert.equal(args.includes('credential.helper='), true)
  assert.equal(
    args.some((item) => item.startsWith('http.https://github.com/.extraheader=AUTHORIZATION: basic ')),
    true,
  )
  assert.equal(
    args.some((item) => item.includes('secret-token')),
    false,
  )
})

test('default branch is main', () => {
  const previous = process.env.GITHUB_DEFAULT_BRANCH
  delete process.env.GITHUB_DEFAULT_BRANCH
  try {
    assert.equal(readGithubConfig().branch, 'main')
  } finally {
    if (previous === undefined) delete process.env.GITHUB_DEFAULT_BRANCH
    else process.env.GITHUB_DEFAULT_BRANCH = previous
  }
})
