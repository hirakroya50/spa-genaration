;(function () {
  const STORAGE_KEY = 'safi_consent'
  const backdrop = document.getElementById('consent-backdrop')
  if (!backdrop) return

  function readStored() {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  }

  function writeStored(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      /* ignore */
    }
  }

  function hide() {
    backdrop.classList.add('hidden')
    backdrop.setAttribute('aria-hidden', 'true')
  }

  function softPost(url, body) {
    try {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true,
      }).catch(function () {})
    } catch {
      /* ignore — static demo has no collect API */
    }
  }

  function recordConsent(given) {
    writeStored(given ? 'yes' : 'no')
    softPost('/api/record_consent', { given: given === true })
  }

  function trackPageViewed() {
    var payload = {
      name: 'page.viewed',
      data: {
        path: location.pathname + location.search,
        device: /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
      },
    }
    // Demo stub: never include name, email, phone, or IP.
    softPost('/api/collect', payload)
    try {
      console.info('[safi analytics]', payload.name, payload.data)
    } catch {
      /* ignore */
    }
  }

  var stored = readStored()
  if (stored === 'yes') {
    hide()
    trackPageViewed()
    return
  }
  if (stored === 'no') {
    hide()
    return
  }

  backdrop.querySelectorAll('[data-consent]').forEach(function (button) {
    button.addEventListener('click', function () {
      var given = button.getAttribute('data-consent') === 'yes'
      recordConsent(given)
      hide()
      if (given) trackPageViewed()
    })
  })
})()
