import { sanitizeQuery } from './query'
import { validateSite } from './sites'
import type { SiteDefinition } from './types'

export interface LaunchResult {
  ok: boolean
  blocked?: boolean
  error?: string
}

export function buildGetUrl(site: SiteDefinition, query: string): string {
  const safeQuery = sanitizeQuery(query)
  const url = new URL(site.url.replace('{query}', encodeURIComponent(safeQuery)))
  if (site.queryKey)
    url.searchParams.set(site.queryKey, safeQuery)
  for (const [key, value] of Object.entries(site.params || {}))
    url.searchParams.set(key, value)
  return url.toString()
}

export function createLaunchForm(site: SiteDefinition, query: string, doc: Document): HTMLFormElement {
  const form = doc.createElement('form')
  form.hidden = true
  form.setAttribute('action', site.url)
  form.setAttribute('method', 'post')
  form.setAttribute('target', '_blank')
  form.setAttribute('rel', 'noopener noreferrer')
  form.noValidate = true

  const appendField = (name: string, value: string) => {
    const input = doc.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = value
    form.append(input)
  }

  for (const [key, value] of Object.entries(site.params || {}))
    appendField(key, value)
  if (site.queryKey)
    appendField(site.queryKey, sanitizeQuery(query))

  return form
}

/** 发起检索跳转；GET 可检测弹窗拦截，POST 由浏览器表单提交 */
export function openSite(site: SiteDefinition, query: string, doc: Document = document): LaunchResult {
  const validation = validateSite(site)
  if (!validation.valid)
    return { ok: false, error: validation.error }

  const safeQuery = sanitizeQuery(query)
  if (!safeQuery)
    return { ok: false, error: '搜索词为空' }

  if (site.method === 'get') {
    // 不能在 features 中传 noopener：Chrome 此时恒返回 null，无法与“被拦截”区分
    const win = window.open(buildGetUrl(site, safeQuery), '_blank')
    if (!win)
      return { ok: false, blocked: true, error: '新标签页被浏览器拦截，请允许本站点弹窗后重试' }
    try {
      win.opener = null
    }
    catch {
      // 跨域窗口可能禁止写入 opener，忽略即可
    }
    return { ok: true }
  }

  try {
    const form = createLaunchForm(site, safeQuery, doc)
    doc.body.append(form)
    form.submit()
    window.setTimeout(() => form.remove(), 1000)
    return { ok: true }
  }
  catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '提交检索请求失败' }
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  }
  catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.append(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      textarea.remove()
      return ok
    }
    catch {
      return false
    }
  }
}
