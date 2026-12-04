import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import {
  ensureInstanceSpa,
  getInstance,
  updateGithubPublish,
  type GithubPublishState,
  type InstanceRecord,
} from './config-service.ts'
import { spaWorkspaceDir } from './spa-workspace-service.ts'

export interface GithubEnvConfig {
  token: string
  owner?: string
  branch: string
  privateRepo: boolean
  authorName: string
  authorEmail: string
}

function withStatus(message: string, status: number): Error {
  const err = new Error(message)
  ;(err as Error & { status: number }).status = status
  return err
}

export function githubRepoName(displayName: string, instanceId: string): string {
  const fromName = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const base = fromName || instanceId
  const prefixed = base.startsWith('safi-') ? base : `safi-${base}`
  return prefixed.slice(0, 100).replace(/-+$/g, '') || instanceId
}

export function readGithubConfig(): GithubEnvConfig {
  const token = process.env.GITHUB_TOKEN?.trim() ?? ''
  const owner = process.env.GITHUB_OWNER?.trim() || undefined
  const branch = process.env.GITHUB_DEFAULT_BRANCH?.trim() || 'main'
  const privateRepo = process.env.GITHUB_REPO_PRIVATE?.trim() !== 'false'
  const authorName = process.env.GIT_AUTHOR_NAME?.trim() || owner || 'SAFI Builder'
  const authorEmail =
    process.env.GIT_AUTHOR_EMAIL?.trim() ||
    (owner ? `${owner}@users.noreply.github.com` : 'safi-builder@users.noreply.github.com')
  return { token, owner, branch, privateRepo, authorName, authorEmail }
}

export function assertGithubReady(config = readGithubConfig()): void {
  if (!config.token) {
    throw withStatus(
      'Add GITHUB_TOKEN to backend/.env (a GitHub personal access token with repo scope). Optional: GITHUB_OWNER, GITHUB_DEFAULT_BRANCH, GIT_AUTHOR_NAME, GIT_AUTHOR_EMAIL.',
      400,
    )
  }
}

function redact(text: string, token: string): string {
  let out = text
  if (token) out = out.split(token).join('[redacted]')
  return out
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/AUTHORIZATION:\s*basic\s+\S+/gi, 'AUTHORIZATION: basic [redacted]')
    .replace(/x-access-token:[^@\s]+/gi, 'x-access-token:[redacted]')
}

function gitEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
  delete env.GIT_ASKPASS
  delete env.SSH_ASKPASS
  return env
}

/** GitHub.com git HTTPS ignores http.extraHeader and uses the host-specific key. */
export function githubGitAuthArgs(token: string): string[] {
  const basic = Buffer.from(`x-access-token:${token}`, 'utf8').toString('base64')
  return [
    '-c',
    'credential.helper=',
    '-c',
    'credential.https://github.com.helper=',
    '-c',
    `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basic}`,
  ]
}

function runGit(spaDir: string, args: string[], token = ''): string {
  const result = spawnSync('git', args, {
    cwd: spaDir,
    encoding: 'utf8',
    env: gitEnv(),
  })
  if (result.status !== 0) {
    const detail = redact((result.stderr || result.stdout || 'git command failed').trim(), token)
    throw withStatus(detail, 500)
  }
  return result.stdout ?? ''
}

function gitOk(spaDir: string, args: string[]): boolean {
  const result = spawnSync('git', args, {
    cwd: spaDir,
    encoding: 'utf8',
    env: gitEnv(),
  })
  return result.status === 0
}

async function githubApi(
  token: string,
  apiPath: string,
  init: RequestInit = {},
): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`https://api.github.com${apiPath}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'safi-spa-builder',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  })
  const text = await response.text()
  let body: unknown = {}
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = { message: text }
    }
  }
  return { status: response.status, body }
}

function apiMessage(body: unknown, fallback: string): string {
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const message = (body as { message: unknown }).message
    if (typeof message === 'string' && message.trim()) return message
  }
  return fallback
}

async function resolveOwner(config: GithubEnvConfig): Promise<string> {
  if (config.owner) return config.owner
  const { status, body } = await githubApi(config.token, '/user')
  if (status === 401 || status === 403) {
    throw withStatus('GitHub rejected GITHUB_TOKEN. Create a token with repo scope and update backend/.env.', 400)
  }
  if (status >= 400) {
    throw withStatus(apiMessage(body, 'Could not read the GitHub account for this token.'), 400)
  }
  const login =
    typeof body === 'object' && body !== null && 'login' in body
      ? (body as { login?: unknown }).login
      : undefined
  if (typeof login !== 'string' || !login.trim()) {
    throw withStatus('GitHub token did not return a username. Set GITHUB_OWNER in backend/.env.', 400)
  }
  return login
}

async function ensureGithubRepo(
  config: GithubEnvConfig,
  owner: string,
  repo: string,
  instanceId: string,
  description: string,
): Promise<{ owner: string; repo: string; htmlUrl: string }> {
  const existing = await githubApi(config.token, `/repos/${owner}/${repo}`)
  if (existing.status === 200) {
    const htmlUrl =
      typeof existing.body === 'object' &&
      existing.body !== null &&
      'html_url' in existing.body &&
      typeof (existing.body as { html_url?: unknown }).html_url === 'string'
        ? (existing.body as { html_url: string }).html_url
        : `https://github.com/${owner}/${repo}`
    return { owner, repo, htmlUrl }
  }

  const payload = {
    name: repo,
    description,
    private: config.privateRepo,
    auto_init: false,
  }

  const user = await githubApi(config.token, '/user')
  const tokenLogin =
    typeof user.body === 'object' && user.body !== null && 'login' in user.body
      ? String((user.body as { login?: unknown }).login ?? '')
      : ''
  const createPath =
    tokenLogin && tokenLogin.toLowerCase() === owner.toLowerCase()
      ? '/user/repos'
      : `/orgs/${owner}/repos`

  let created = await githubApi(config.token, createPath, {
    method: 'POST',
    body: JSON.stringify(payload),
  })

  if (created.status === 422) {
    const fallbackName = githubRepoName(`${repo}-${instanceId.replace(/^inst-/, '')}`, instanceId)
    created = await githubApi(config.token, createPath, {
      method: 'POST',
      body: JSON.stringify({ ...payload, name: fallbackName }),
    })
    if (created.status === 201 || created.status === 200) {
      return readCreatedRepo(created.body, owner, fallbackName)
    }
  }

  if (created.status === 201 || created.status === 200) {
    return readCreatedRepo(created.body, owner, repo)
  }
  if (created.status === 401 || created.status === 403) {
    throw withStatus(
      'GitHub rejected the token for creating a repository. Use a PAT with repo scope (and org access if GITHUB_OWNER is an organization).',
      400,
    )
  }
  throw withStatus(apiMessage(created.body, `Could not create GitHub repository ${owner}/${repo}.`), 400)
}

function readCreatedRepo(
  body: unknown,
  fallbackOwner: string,
  fallbackRepo: string,
): { owner: string; repo: string; htmlUrl: string } {
  const record = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  const fullName = typeof record.full_name === 'string' ? record.full_name : `${fallbackOwner}/${fallbackRepo}`
  const [owner, repo] = fullName.split('/')
  const htmlUrl = typeof record.html_url === 'string' ? record.html_url : `https://github.com/${fullName}`
  return { owner: owner || fallbackOwner, repo: repo || fallbackRepo, htmlUrl }
}

function ensureLocalGit(spaDir: string, branch: string, config: GithubEnvConfig): void {
  if (!fs.existsSync(path.join(spaDir, '.git'))) {
    if (!gitOk(spaDir, ['init', '-b', branch])) {
      runGit(spaDir, ['init'], config.token)
      runGit(spaDir, ['checkout', '-B', branch], config.token)
    }
  } else if (!gitOk(spaDir, ['rev-parse', '--abbrev-ref', 'HEAD'])) {
    runGit(spaDir, ['checkout', '-B', branch], config.token)
  }
}

function commitIfNeeded(spaDir: string, config: GithubEnvConfig, displayName: string): boolean {
  runGit(spaDir, ['add', '-A'], config.token)
  const dirty = runGit(spaDir, ['status', '--porcelain'], config.token).trim()
  const hasHead = gitOk(spaDir, ['rev-parse', 'HEAD'])
  if (!dirty && hasHead) return false
  if (!dirty && !hasHead) {
    throw withStatus('SPA workspace has no files to commit.', 500)
  }
  runGit(
    spaDir,
    [
      '-c',
      `user.name=${config.authorName}`,
      '-c',
      `user.email=${config.authorEmail}`,
      'commit',
      '-m',
      `Publish ${displayName}`,
    ],
    config.token,
  )
  return true
}

function setOrigin(spaDir: string, owner: string, repo: string, token: string): void {
  const url = `https://github.com/${owner}/${repo}.git`
  if (gitOk(spaDir, ['remote', 'get-url', 'origin'])) {
    runGit(spaDir, ['remote', 'set-url', 'origin', url], token)
    return
  }
  runGit(spaDir, ['remote', 'add', 'origin', url], token)
}

function pushBranch(spaDir: string, branch: string, token: string): void {
  runGit(spaDir, [...githubGitAuthArgs(token), 'push', '-u', 'origin', `HEAD:${branch}`], token)
}

export async function publishInstanceToGithub(instanceId: string): Promise<{
  instance: InstanceRecord
  github: GithubPublishState
  created: boolean
  committed: boolean
}> {
  assertGithubReady()
  const existing = getInstance(instanceId)
  if (!existing) {
    throw withStatus('Instance not found', 404)
  }
  const instance = ensureInstanceSpa(instanceId)
  const spaDir = spaWorkspaceDir(instanceId)
  if (!fs.existsSync(path.join(spaDir, 'package.json'))) {
    throw withStatus('SPA workspace is missing. Open the instance once so it can be generated.', 400)
  }

  const config = readGithubConfig()
  const owner = await resolveOwner(config)
  const branch = instance.github?.branch || config.branch
  const repo = instance.github?.repo || githubRepoName(instance.displayName, instance.id)
  const alreadyLinked = Boolean(instance.github?.repo)
  const remote = alreadyLinked
    ? {
        owner: instance.github!.owner,
        repo: instance.github!.repo,
        htmlUrl: instance.github!.htmlUrl,
      }
    : await ensureGithubRepo(config, owner, repo, instance.id, instance.displayName)

  ensureLocalGit(spaDir, branch, config)
  const committed = commitIfNeeded(spaDir, config, instance.displayName)
  setOrigin(spaDir, remote.owner, remote.repo, config.token)
  pushBranch(spaDir, branch, config.token)

  const github: GithubPublishState = {
    owner: remote.owner,
    repo: remote.repo,
    branch,
    htmlUrl: remote.htmlUrl,
    pushedAt: new Date().toISOString(),
  }
  const updated = updateGithubPublish(instance.id, github)
  return { instance: updated, github, created: !alreadyLinked, committed }
}
