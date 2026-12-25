import type { UiMode } from '~/core'

export const HOST_ID = 'douban-movie-download'

export function getHost(): HTMLElement | null {
  return document.getElementById(HOST_ID)
}

export function createHost(): HTMLElement {
  const existing = getHost()
  if (existing)
    return existing

  const host = document.createElement('div')
  host.id = HOST_ID
  return host
}

export function placeHost(host: HTMLElement, mode: UiMode): void {
  if (mode === 'floating') {
    host.classList.remove('entry-host-inline')
    host.classList.add('entry-host-floating')
    if (host.parentElement !== document.body)
      document.body.append(host)
    return
  }

  const h1 = document.querySelector('#content h1') || document.querySelector('h1')
  host.classList.remove('entry-host-floating')
  host.classList.add('entry-host-inline')
  if (h1 && h1.parentElement)
    h1.insertAdjacentElement('afterend', host)
  else
    document.body.prepend(host)
}

export function getPageHiddenKey(): string {
  return `douban-entry-hidden:${location.pathname}`
}

export function isHiddenOnPage(): boolean {
  try {
    return sessionStorage.getItem(getPageHiddenKey()) === '1'
  }
  catch {
    return false
  }
}

export function hideOnPage(): void {
  try {
    sessionStorage.setItem(getPageHiddenKey(), '1')
  }
  catch {
    // 忽略隐私模式下 sessionStorage 不可用
  }
  getHost()?.remove()
}
