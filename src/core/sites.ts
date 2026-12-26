import type { PageType, SiteDefinition } from './types'

const MOVIE: SiteDefinition['pageTypes'] = ['movie']
const BOOK: SiteDefinition['pageTypes'] = ['book']

/**
 * 预置站点清单（2026-12-26 实测核验）
 * - 已移除失效入口：BT天堂（域名停放）、迅雷电影天堂（搜索失效）、音范丝4K（跳转 AI 站）、
 *   磁力引擎（502）、LIBVIO（域名停用）、movie-web（401）、安娜的档案（域名失效/不可达）
 * - 已更新：zlibrary 迁移至 zh.z-library.im
 * - 新增：555电影、欧乐影院、爱壹帆、哔哩哔哩、1905电影网、微信读书
 */
export const DEFAULT_SITES: SiteDefinition[] = [
  {
    id: 'btsj6',
    name: 'BT世界网',
    category: 'download',
    url: 'https://www.btsj6.com/',
    method: 'get',
    queryKey: 's',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: '555dy',
    name: '555电影',
    category: 'online',
    url: 'https://www.555dy1.com/vodsearch/-------------.html',
    method: 'get',
    queryKey: 'wd',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'olevod',
    name: '欧乐影院',
    category: 'online',
    url: 'https://www.olevod.com/search',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'iyf',
    name: '爱壹帆',
    category: 'online',
    url: 'https://www.iyf.tv/search/{query}',
    method: 'get',
    queryKey: '',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: MOVIE,
  },
  {
    id: 'bilibili',
    name: '哔哩哔哩',
    category: 'online',
    url: 'https://search.bilibili.com/all',
    method: 'get',
    queryKey: 'keyword',
    params: {},
    enabled: true,
    builtin: true,
    legal: true,
    pageTypes: MOVIE,
    note: '正版视频平台',
  },
  {
    id: '1905',
    name: '1905电影网',
    category: 'online',
    url: 'https://www.1905.com/search/',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: true,
    legal: true,
    pageTypes: MOVIE,
    note: '电影频道正版片库',
  },
  {
    id: 'zlib',
    name: 'z-library',
    category: 'download',
    url: 'https://zh.z-library.im/s/{query}',
    method: 'get',
    queryKey: '',
    params: {},
    enabled: true,
    builtin: true,
    pageTypes: BOOK,
  },
  {
    id: 'weread',
    name: '微信读书',
    category: 'online',
    url: 'https://weread.qq.com/web/search/global',
    method: 'get',
    queryKey: 'keyword',
    params: {},
    enabled: true,
    builtin: true,
    legal: true,
    pageTypes: BOOK,
    note: '正版电子书平台',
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
    pageTypes: BOOK,
    note: '开放图书目录',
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
    pageTypes: BOOK,
    note: '正版电子书平台',
  },
  {
    id: 'tencent-video',
    name: '腾讯视频',
    category: 'online',
    url: 'https://v.qq.com/x/search/',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: MOVIE,
    note: '正版视频平台',
  },
  {
    id: 'iqiyi',
    name: '爱奇艺',
    category: 'online',
    url: 'https://so.iqiyi.com/so/q_{query}',
    method: 'get',
    queryKey: '',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: MOVIE,
    note: '正版视频平台',
  },
  {
    id: 'mgtv',
    name: '芒果TV',
    category: 'online',
    url: 'https://so.mgtv.com/so',
    method: 'get',
    queryKey: 'k',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: MOVIE,
    note: '正版视频平台',
  },
  {
    id: 'shuge',
    name: '书格',
    category: 'online',
    url: 'https://www.shuge.org/',
    method: 'get',
    queryKey: 's',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: BOOK,
    note: '古籍数字图书馆',
  },
  {
    id: 'gutenberg',
    name: 'Project Gutenberg',
    category: 'online',
    url: 'https://www.gutenberg.org/ebooks/search/',
    method: 'get',
    queryKey: 'query',
    params: {},
    enabled: true,
    builtin: false,
    legal: true,
    pageTypes: BOOK,
    note: '公共领域电子书',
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
