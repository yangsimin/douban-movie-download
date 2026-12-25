import { createApp } from 'vue'
import App from './views/App.vue'
import { createHost, isHiddenOnPage, placeHost } from './host'
import { extractSubject, loadSettings } from '~/core'
import { setupApp } from '~/logic/common-setup'

void (async () => {
  const settings = await loadSettings()
  if (!settings.enabled || isHiddenOnPage())
    return

  const subject = extractSubject(document, location.href)
  const host = createHost()
  const root = document.createElement('div')
  const styleEl = document.createElement('link')
  const shadowDOM = host.attachShadow?.({ mode: __DEV__ ? 'open' : 'closed' }) || host

  styleEl.setAttribute('rel', 'stylesheet')
  styleEl.setAttribute('href', browser.runtime.getURL('dist/contentScripts/style.css'))
  shadowDOM.appendChild(styleEl)
  shadowDOM.appendChild(root)

  placeHost(host, settings.uiMode)
  const app = createApp(App, { initialSettings: settings, initialSubject: subject })
  setupApp(app)
  app.mount(root)
})()
