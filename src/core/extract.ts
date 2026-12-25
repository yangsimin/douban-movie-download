import type { PageType, SubjectInfo } from './types'

const DOUBAN_SUBJECT = /^https?:\/\/(movie|book|music|game)\.douban\.com\/subject\/[^/?#]+/

export function detectPageType(url: string): PageType | null {
  const match = DOUBAN_SUBJECT.exec(url)
  return match ? (match[1] as PageType) : null
}

function normalizeText(value: string | null | undefined): string {
  return (value || '')
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function textOf(el: Element | null | undefined): string {
  return normalizeText(el?.textContent)
}

function getMeta(doc: Document, key: string): string {
  const el = doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)
  return normalizeText(el?.getAttribute('content'))
}

/** 清洗豆瓣标题中的固定后缀与装饰符号 */
export function cleanTitle(raw: string | null | undefined): string {
  return normalizeText(raw)
    .replace(/的剧情简介/g, '')
    .replace(/·\s*·\s*·\s*·\s*·\s*·/g, '')
    .replace(/\s*[-–—]\s*豆瓣$/g, '')
    .replace(/\s*\(豆瓣\)$/g, '')
    .replace(/\s*\(\d{4}\)\s*$/g, '')
    .replace(/^[「『"']|[」』"']$/g, '')
    .trim()
    .slice(0, 200)
}

function readInfoField(doc: Document, label: string): string {
  const labels = Array.from(doc.querySelectorAll('#info .pl'))
  for (const node of labels) {
    if (normalizeText(node.textContent).replace(/:$/, '') !== label)
      continue

    const parts: string[] = []
    let sibling = node.nextSibling
    while (sibling) {
      if (sibling.nodeType === 3) {
        parts.push(sibling.textContent || '')
      }
      else if (sibling instanceof Element) {
        if (sibling.classList.contains('pl') || sibling.tagName === 'BR')
          break
        parts.push(textOf(sibling))
      }
      sibling = sibling.nextSibling
    }
    return normalizeText(parts.join(' '))
  }
  return ''
}

function firstNonEmpty(values: Array<string | null | undefined>): string {
  for (const value of values) {
    const cleaned = cleanTitle(value)
    if (cleaned)
      return cleaned
  }
  return ''
}

function extractYear(doc: Document, rawTitle: string): string | undefined {
  const candidates = [
    textOf(doc.querySelector('h1 .year')),
    textOf(doc.querySelector('#content h1 .year')),
    getMeta(doc, 'og:title'),
    documentTitleFrom(doc),
    readInfoField(doc, '上映日期'),
    readInfoField(doc, '出版年'),
    readInfoField(doc, '发行日期'),
    rawTitle,
  ]
  for (const candidate of candidates) {
    const match = /(?:^|[^\d])(\d{4})(?:[^\d]|$)/.exec(candidate)
    if (match) {
      const year = Number(match[1])
      if (year >= 1870 && year <= 2100)
        return match[1]
    }
  }
  return undefined
}

function documentTitleFrom(doc: Document): string {
  return normalizeText(doc.title)
}

function splitAliases(raw: string): string[] {
  if (!raw)
    return []
  return raw
    .split(/\s*\/\s*|;|；/)
    .map(item => cleanTitle(item))
    .filter(item => item.length > 0 && item.length <= 120)
    .slice(0, 8)
}

/** 多策略提取豆瓣条目信息；任一策略失败时逐级回退，返回 null 表示无法识别 */
export function extractSubject(doc: Document, url: string): SubjectInfo | null {
  const pageType = detectPageType(url)
  if (!pageType)
    return null

  const ogTitle = getMeta(doc, 'og:title')
  const docTitle = documentTitleFrom(doc)

  const candidates = pageType === 'movie'
    ? [
        textOf(doc.querySelector('h1 [property="v:itemreviewed"]')),
        textOf(doc.querySelector('.related-info > h2')),
        textOf(doc.querySelector('h1 > span:first-child')),
        ogTitle,
        docTitle,
      ]
    : [
        textOf(doc.querySelector('h1 [property="v:itemreviewed"]')),
        textOf(doc.querySelector('h1 > :first-child')),
        ogTitle,
        docTitle,
      ]

  const rawTitle = firstNonEmpty(candidates)
  if (!rawTitle)
    return null

  const title = cleanTitle(rawTitle)
  if (!title || title === '豆瓣')
    return null

  const year = extractYear(doc, rawTitle)
  const originalTitle = firstNonEmpty([
    readInfoField(doc, '原名'),
    readInfoField(doc, '原文名'),
    readInfoField(doc, '又名'),
  ])
  const author = firstNonEmpty([
    readInfoField(doc, '作者'),
    readInfoField(doc, '导演'),
    readInfoField(doc, '表演者'),
    readInfoField(doc, '开发商'),
  ])
  const isbn = readInfoField(doc, 'ISBN').replace(/[^\dXx]/g, '') || undefined
  const aliases = splitAliases(firstNonEmpty([readInfoField(doc, '又名'), originalTitle]))
    .filter(alias => alias !== title)

  return {
    pageType,
    title,
    year,
    originalTitle: (originalTitle && originalTitle !== title) ? originalTitle : undefined,
    author: author || undefined,
    isbn,
    aliases,
  }
}
