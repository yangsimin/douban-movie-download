import { OPEN_OPTIONS_MESSAGE } from '~/core/messaging'
import { loadSettings } from '~/core/settings'

// only on dev mode
if (import.meta.hot) {
  // @ts-expect-error for background HMR
  import('/@vite/client')
  // load latest content script
  import('./contentScriptHMR')
}

browser.runtime.onInstalled.addListener(() => {
  void loadSettings()
})

browser.runtime.onMessage.addListener((message: unknown) => {
  if (message && typeof message === 'object' && (message as { type?: string }).type === OPEN_OPTIONS_MESSAGE) {
    browser.runtime.openOptionsPage()
    return Promise.resolve({ ok: true })
  }
  return undefined
})
