export type PageType = 'movie' | 'book' | 'music' | 'game'
export type SiteCategory = 'download' | 'online'
export type HttpMethod = 'get' | 'post'
export type UiMode = 'inline' | 'floating'
export type ThemeMode = 'auto' | 'light' | 'dark'
export type QueryStrategy = 'title' | 'title-year' | 'original' | 'author'

export interface SiteDefinition {
  id: string
  name: string
  category: SiteCategory
  url: string
  method: HttpMethod
  /** 搜索词参数名；当 url 含 {query} 占位符时可为空 */
  queryKey: string
  params: Record<string, string>
  enabled: boolean
  builtin: boolean
  /** 适用的豆瓣条目类型；留空表示全部 */
  pageTypes?: PageType[]
  /** 合法发行 / 公共领域 / 馆藏类入口 */
  legal?: boolean
  note?: string
}

export interface SubjectInfo {
  pageType: PageType
  title: string
  year?: string
  originalTitle?: string
  author?: string
  isbn?: string
  aliases: string[]
}

export interface HistoryEntry {
  id: string
  timestamp: number
  pageType: PageType
  title: string
  query: string
  siteId: string
  siteName: string
  category: SiteCategory
}

export interface SiteStat {
  success: number
  failure: number
  consecutiveFailure: number
  lastUsed?: number
}

export interface Settings {
  settingsVersion: number
  enabled: boolean
  uiMode: UiMode
  defaultCollapsed: boolean
  theme: ThemeMode
  queryStrategy: QueryStrategy
  historyEnabled: boolean
  historyLimit: number
  failureThreshold: number
  sites: SiteDefinition[]
  siteStats: Record<string, SiteStat>
  history: HistoryEntry[]
}
