import type { PageType, SiteDefinition } from './types'

const MOVIE: SiteDefinition['pageTypes'] = ['movie']
const BOOK: SiteDefinition['pageTypes'] = ['book']

/** 项目历史预置站点：保持原有 URL、方法、参数不变，仅由用户配置启停与排序 */
export const DEFAULT_SITES: SiteDefinition[] = [
  {
    id: 'bt-tt',
    name: 'BT天堂',
    category: 'download',
    url: 'https://www.bt-tt.com/e/search/',
    method: 'post',
    queryKey: 'keyboard',
    params: { show: 'title,newstext', searchType: '影视搜索' },
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'xl720',
    name: '迅雷电影天堂',
    category: 'download',
    url: 'https://www.xl720.com/',
    method: 'get',
    queryKey: 's',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'btsj6',
    name: 'BT世界网',
    category: 'download',
    url: 'https://www.btsj6.com',
    method: 'get',
    queryKey: 's',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'yinfans',
    name: '音范丝4K',
    category: 'download',
    url: 'https://www.yinfans.me',
    method: 'get',
    queryKey: 's',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'eclyq',
    name: '磁力引擎',
    category: 'download',
    url: 'http://eclyq.one',
    method: 'post',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'libvio',
    name: 'LIBVIO',
    category: 'online',
    url: 'https://www.libvio.vip/search/-------------.html',
    method: 'get',
    queryKey: 'wd',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'movie-web',
    name: 'movie-web',
    category: 'online',
    url: 'https://movie-web.app/browse/{query}',
    method: 'get',
    queryKey: '',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'annas-archive',
    name: '安娜的档案',
    category: 'download',
    url: 'https://zh.annas-archive.gs/search',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: BOOK,
  },
  {
    id: 'zlibrary',
    name: 'zlibrary',
    category: 'download',
    url: 'https://zh.zlibrary-global.se/s/',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: BOOK,
  },
]

/** 合法发行 / 公共领域 / 馆藏类入口预设，默认不启用，可在配置中心一键添加 */
export const LEGAL_SITE_PRESETS: SiteDefinition[] = [
  {
    id: 'archive-org',
    name: '互联网档案馆',
    category: 'online',
    url: 'https://archive.org/search',
    method: 'get',
    queryKey: 'query',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    note: '公共领域与开放授权馆藏',
  },
  {
    id: 'open-library',
    name: 'Open Library',
    category: 'online',
    url: 'https://openlibrary.org/search',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: ['book'],
    note: '开放图书目录',
  },
  {
    id: 'google-books',
    name: 'Google Books',
    category: 'online',
    url: 'https://books.google.com/books',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: ['book'],
    note: '图书检索与正版购买入口',
  },
  {
    id: 'douban-read',
    name: '豆瓣阅读',
    category: 'online',
    url: 'https://read.douban.com/search',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: ['book'],
    note: '正版电子书平台',
  },
]

export function cloneSites(sites: SiteDefinition[] = DEFAULT_SITES): SiteDefinition[] {
  return sites.map(site => ({
    ...site,
    params: { ...site.params },
    pageTypes: site.pageTypes ? [...site.pageTypes] : undefined,
  }))
}

export interface SiteValidationResult {
  valid: boolean
  error?: string
}

/** 仅允许 http/https，禁止脚本型协议与危险字符 */
export function validateSite(site: SiteDefinition): SiteValidationResult {
  if (!site.name?.trim())
    return { valid: false, error: '站点名称不能为空' }

  let url: URL
  try {
    url = new URL(site.url.trim().replace('{query}', 'QUERY'))
  }
  catch {
    return { valid: false, error: '站点 URL 格式不正确' }
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:')
    return { valid: false, error: '仅支持 http / https 协议' }

  if (site.method !== 'get' && site.method !== 'post')
    return { valid: false, error: '请求方式仅支持 GET / POST' }

  if (site.category !== 'download' && site.category !== 'online')
    return { valid: false, error: '站点分类不正确' }

  const hasUrlTemplate = site.url.includes('{query}')
  if (!hasUrlTemplate && !site.queryKey.trim())
    return { valid: false, error: '请填写搜索词参数名，或在 URL 中使用 {query}' }

  if (site.queryKey && !/^[A-Za-z0-9_.\-[\]]+$/.test(site.queryKey))
    return { valid: false, error: '搜索词参数名包含非法字符' }

  for (const [key, value] of Object.entries(site.params || {})) {
    if (!/^[A-Za-z0-9_.\-[\]]+$/.test(key))
      return { valid: false, error: `固定参数名包含非法字符：${key}` }
    if (typeof value !== 'string' || value.length > 500)
      return { valid: false, error: `固定参数值过长或类型错误：${key}` }
  }

  return { valid: true }
}

export function getSitesForPage(sites: SiteDefinition[], pageType: PageType): SiteDefinition[] {
  return sites.filter(site =>
    site.enabled
    && (!site.pageTypes || site.pageTypes.length === 0 || site.pageTypes.includes(pageType)),
  )
}
