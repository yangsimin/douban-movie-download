/** 监听豆瓣 SPA 路由变化（pushState / replaceState / popstate / DOM 更新） */
export function watchRouteChanges(onChange: (url: string) => void): () => void {
  let current = location.href
  const check = () => {
    if (location.href === current)
      return
    current = location.href
    onChange(current)
  }

  const originalPushState = history.pushState
  const originalReplaceState = history.replaceState
  history.pushState = function (...args: Parameters<History['pushState']>) {
    originalPushState.apply(this, args)
    check()
  }
  history.replaceState = function (...args: Parameters<History['replaceState']>) {
    originalReplaceState.apply(this, args)
    check()
  }

  window.addEventListener('popstate', check)
  const observer = new MutationObserver(check)
  observer.observe(document.getElementById('content') || document.body, { childList: true })

  return () => {
    history.pushState = originalPushState
    history.replaceState = originalReplaceState
    window.removeEventListener('popstate', check)
    observer.disconnect()
  }
}
