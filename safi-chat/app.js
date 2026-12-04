const chatView = document.getElementById('chat-view')
const instancesView = document.getElementById('instances-view')
const workspace = document.getElementById('workspace')
const emptyState = document.getElementById('empty-state')
const chatLog = document.getElementById('chat-log')
const chatForm = document.getElementById('chat-form')
const chatInput = document.getElementById('chat-input')
const sendBtn = document.getElementById('send-btn')
const stageTitle = document.getElementById('stage-title')
const togglePreviewBtn = document.getElementById('toggle-preview-btn')
const previewPane = document.getElementById('preview-pane')
const previewFrame = document.getElementById('preview-frame')
const previewUrlEl = document.getElementById('preview-url')
const spaPathEl = document.getElementById('spa-path')
const previewHealthEl = document.getElementById('preview-health')
const reloadPreviewBtn = document.getElementById('reload-preview-btn')
const gitPushBtn = document.getElementById('git-push-btn')
const githubUrlEl = document.getElementById('github-url')
const instanceList = document.getElementById('instance-list')
const instancesEmpty = document.getElementById('instances-empty')
const statusEl = document.getElementById('status')

/** @type {{ id: string, previewUrl: string, displayName?: string } | null} */
let currentInstance = null
/** @type {{ role: 'user' | 'assistant', content: string }[]} */
let chatHistory = []
let previewOpen = true
let sending = false

function setStatus(text) {
  statusEl.textContent = text
}

function route() {
  const hash = location.hash || '#/'
  if (hash.startsWith('#/instances')) {
    showInstances()
    return
  }
  const match = hash.match(/^#\/i\/([a-z0-9-]+)/)
  showChat()
  if (match) {
    openInstance(match[1]).catch((error) => {
      setStatus(error instanceof Error ? error.message : 'Could not load instance')
    })
    return
  }
  startNewChat()
}

function showChat() {
  chatView.hidden = false
  instancesView.hidden = true
}

function showInstances() {
  chatView.hidden = true
  instancesView.hidden = false
  loadInstanceList().catch((error) => {
    setStatus(error instanceof Error ? error.message : 'Could not load instances')
  })
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (response.status === 204) return {}
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(body.error || `Request failed (${response.status})`)
  }
  return body
}

function appendMessage(role, text) {
  emptyState.hidden = true
  chatLog.hidden = false
  const div = document.createElement('div')
  div.className = `msg ${role}`
  div.textContent = text
  chatLog.appendChild(div)
  chatLog.scrollTop = chatLog.scrollHeight
}

function resetChat() {
  chatHistory = []
  chatLog.replaceChildren()
  chatLog.hidden = true
  emptyState.hidden = false
}

function startNewChat() {
  currentInstance = null
  previewOpen = true
  resetChat()
  hidePreview()
  togglePreviewBtn.hidden = true
  stageTitle.textContent = 'New chat'
  setStatus('')
}

function hidePreview() {
  previewPane.hidden = true
  workspace.classList.remove('with-preview')
  previewFrame.removeAttribute('src')
  spaPathEl.hidden = true
  spaPathEl.textContent = ''
  githubUrlEl.hidden = true
  githubUrlEl.textContent = ''
  togglePreviewBtn.textContent = 'Show preview'
}

function revealPreviewChrome() {
  togglePreviewBtn.hidden = false
  togglePreviewBtn.textContent = previewOpen ? 'Hide preview' : 'Show preview'
  if (!previewOpen) {
    hidePreview()
    previewPane.hidden = true
    return
  }
  previewPane.hidden = false
  workspace.classList.add('with-preview')
}

async function refreshPreviewHealth() {
  if (!currentInstance) {
    previewHealthEl.hidden = true
    return { ok: false }
  }
  const health = await api(`/api/instances/${currentInstance.id}/preview-status`)
  if (health.ok) {
    previewHealthEl.hidden = true
    previewHealthEl.textContent = ''
    previewHealthEl.classList.remove('warn')
    return health
  }
  previewHealthEl.hidden = false
  previewHealthEl.classList.add('warn')
  previewHealthEl.textContent = `Preview server is not running. ${health.devHint}`
  return health
}

function reloadPreview() {
  if (!currentInstance?.previewUrl || !previewOpen) return
  refreshPreviewHealth()
    .then((health) => {
      if (!health.ok) {
        previewFrame.removeAttribute('src')
        return
      }
      const url = new URL(currentInstance.previewUrl)
      url.searchParams.set('_t', String(Date.now()))
      previewFrame.src = url.toString()
    })
    .catch((error) => {
      setStatus(error instanceof Error ? error.message : 'Could not check preview')
    })
}

function attachInstance(instance, { reload = true } = {}) {
  currentInstance = instance
  emptyState.hidden = true
  chatLog.hidden = false
  stageTitle.textContent = instance.displayName || instance.id
  previewUrlEl.textContent = instance.previewUrl
  if (instance.spaPath) {
    spaPathEl.hidden = false
    spaPathEl.textContent = `SPA folder: ${instance.spaPath}`
  } else {
    spaPathEl.hidden = true
    spaPathEl.textContent = ''
  }
  if (instance.github?.htmlUrl) {
    githubUrlEl.hidden = false
    githubUrlEl.textContent = `${instance.github.owner}/${instance.github.repo} (${instance.github.branch})`
  } else {
    githubUrlEl.hidden = true
    githubUrlEl.textContent = ''
  }
  revealPreviewChrome()
  if (reload && previewOpen) reloadPreview()
}

async function openInstance(instanceId) {
  const data = await api(`/api/instances/${instanceId}`)
  resetChat()
  chatHistory = Array.isArray(data.messages) ? data.messages : []
  if (chatHistory.length) {
    emptyState.hidden = true
    chatLog.hidden = false
    for (const turn of chatHistory) {
      appendMessage(turn.role, turn.content)
    }
  }
  previewOpen = true
  attachInstance(data.instance)
  setStatus('')
}

async function loadInstanceList() {
  const data = await api('/api/instances')
  instanceList.replaceChildren()
  if (!data.instances.length) {
    instancesEmpty.hidden = false
    return
  }
  instancesEmpty.hidden = true
  for (const instance of data.instances) {
    const item = document.createElement('li')
    const link = document.createElement('a')
    link.href = `#/i/${instance.id}`
    const title = document.createElement('strong')
    title.textContent = instance.displayName || instance.id
    const meta = document.createElement('span')
    meta.textContent = new Date(instance.updatedAt).toLocaleString()
    link.append(title, meta)
    item.appendChild(link)
    instanceList.appendChild(item)
  }
}

togglePreviewBtn.addEventListener('click', () => {
  if (!currentInstance) return
  previewOpen = !previewOpen
  revealPreviewChrome()
  if (previewOpen) reloadPreview()
})

reloadPreviewBtn.addEventListener('click', reloadPreview)

gitPushBtn.addEventListener('click', async () => {
  if (!currentInstance || gitPushBtn.disabled) return
  gitPushBtn.disabled = true
  setStatus('Pushing to GitHub…')
  try {
    const result = await api(`/api/instances/${currentInstance.id}/git-push`, { method: 'POST' })
    attachInstance(result.instance, { reload: false })
    const url = result.github?.htmlUrl || ''
    setStatus(url ? `Pushed to ${url}` : 'Pushed to GitHub')
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'Git push failed')
  } finally {
    gitPushBtn.disabled = false
  }
})

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (sending) return
  const message = chatInput.value.trim()
  if (!message) return
  chatInput.value = ''
  appendMessage('user', message)
  chatHistory.push({ role: 'user', content: message })
  sending = true
  sendBtn.disabled = true
  try {
    setStatus('Thinking…')
    const result = await api('/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        history: chatHistory.slice(0, -1),
        instanceId: currentInstance?.id,
      }),
    })
    const reply = result.reply || '(no reply)'
    appendMessage('assistant', reply)
    chatHistory.push({ role: 'assistant', content: reply })
    if (result.instance) {
      const created = result.created && (!location.hash.startsWith('#/i/') || location.hash !== `#/i/${result.instance.id}`)
      attachInstance(result.instance)
      if (created) {
        history.replaceState(null, '', `#/i/${result.instance.id}`)
      }
      setStatus(result.configUpdated ? 'Preview updated' : '')
    } else {
      setStatus('')
    }
  } catch (error) {
    appendMessage('system', error instanceof Error ? error.message : 'Chat failed')
    setStatus('Chat failed')
  } finally {
    sending = false
    sendBtn.disabled = false
    chatInput.focus()
  }
})

chatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    chatForm.requestSubmit()
  }
})

window.addEventListener('hashchange', route)
route()
