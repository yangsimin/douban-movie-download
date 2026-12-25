export interface HostStyle {
  fontFamily: string
  fontSize: string
  textColor: string
  mutedColor: string
  linkColor: string
  greenColor: string
  surfaceColor: string
  borderColor: string
}

const FALLBACK: HostStyle = {
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSize: '12px',
  textColor: '#494949',
  mutedColor: '#666666',
  linkColor: '#37a',
  greenColor: '#007722',
  surfaceColor: '#ffffff',
  borderColor: '#dddddd',
}

function pick(doc: Document, selector: string): HTMLElement | null {
  const el = doc.querySelector(selector)
  return el instanceof HTMLElement ? el : null
}

function safeColor(value: string, fallback: string): string {
  const trimmed = value.trim()
  return (trimmed && trimmed !== 'rgba(0, 0, 0, 0)' && trimmed !== 'transparent') ? trimmed : fallback
}

function isDoubanGreen(color: string): boolean {
  const match = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(color)
  if (!match)
    return false
  const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])]
  return g > r + 25 && g > b + 20 && g > 80 && r < 120
}

/** 采样宿主页面真实字体与配色，使注入界面与豆瓣（含暗色插件/改版）保持一致 */
export function sampleHostStyle(doc: Document = document): HostStyle {
  const body = pick(doc, 'body')
  const bodyStyle = body ? getComputedStyle(body) : null
  const link = pick(doc, '#info a, .pl a, a[href*="douban.com"]')
  const linkStyle = link ? getComputedStyle(link) : null
  const label = pick(doc, '#info .pl, .pl')
  const labelStyle = label ? getComputedStyle(label) : null
  const title = pick(doc, '#content h1, h1')
  const titleStyle = title ? getComputedStyle(title) : null
  const nav = pick(doc, '#db-global-nav, .top-nav, .global-nav, .nav-primary')
  const navStyle = nav ? getComputedStyle(nav) : null

  const rawSize = Number.parseFloat(bodyStyle?.fontSize || '12')
  const fontSize = `${Math.min(13, Math.max(12, Number.isFinite(rawSize) ? rawSize : 12))}px`
  const navBg = safeColor(navStyle?.backgroundColor || '', '')

  return {
    fontFamily: bodyStyle?.fontFamily || FALLBACK.fontFamily,
    fontSize,
    textColor: safeColor(titleStyle?.color || '', FALLBACK.textColor),
    mutedColor: safeColor(labelStyle?.color || '', FALLBACK.mutedColor),
    linkColor: safeColor(linkStyle?.color || '', FALLBACK.linkColor),
    greenColor: isDoubanGreen(navBg) ? navBg : FALLBACK.greenColor,
    surfaceColor: safeColor(bodyStyle?.backgroundColor || '', FALLBACK.surfaceColor),
    borderColor: FALLBACK.borderColor,
  }
}

export function hostStyleVars(style: HostStyle): Record<string, string> {
  return {
    '--host-font': style.fontFamily,
    '--host-size': style.fontSize,
    '--host-text': style.textColor,
    '--host-muted': style.mutedColor,
    '--host-link': style.linkColor,
    '--host-green': style.greenColor,
    '--host-surface': style.surfaceColor,
    '--host-border': style.borderColor,
  }
}
