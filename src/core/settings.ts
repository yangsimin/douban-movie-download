import browser from 'webextension-polyfill'
import { DEFAULT_SITES, cloneSites, validateSite } from './sites'
import type { HistoryEntry, QueryStrategy, Settings, SiteDefinition, ThemeMode, UiMode } from './types'

export const SETTINGS_KEY = 'douban-entry-settings'
/** v2：刷新内置站点清单（2026-12 实测核验，移除失效入口并新增可用入口） */
export const SETTINGS_VERSION = 2

const UI_MODES: UiMode[] = ['inline', 'floating']
const THEMES: ThemeMode[] = ['auto', 'light', 'dark']
const STRATEGIES: QueryStrategy[] = ['title', 'title-year', 'original', 'author']

export function createDefaultSettings(): Settings {
  return {
    settingsVersion: SETTINGS_VERSION,
    enabled: true,
    uiMode: 'inline',
    defaultCollapsed: false,
    theme: 'auto',
    queryStrategy: 'title-year',
    historyEnabled: false,
    historyLimit: 50,
    failureThreshold: 3,
    sites: cloneSites(),
    siteStats: {},
    history: [],
  }
}

function pickEnum<T>(value: unknown, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? Math.min(max, Math.max(min, Math.round(num))) : fallback
}

function normalizeSites(raw: unknown): SiteDefinition[] {
  if (!Array.isArray(raw) || raw.length === 0)
    return cloneSites()

  const seen = new Set<string>()
  const result: SiteDefinition[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object')
      continue
    const candidate = item as Partial<SiteDefinition>
    const site: SiteDefinition = {
      id: (typeof candidate.id === 'string' && candidate.id.trim()) ? candidate.id.trim() : `site-${result.length + 1}`,
      name: typeof candidate.name === 'string' ? candidate.name.trim() : '',
      category: candidate.category === 'online' ? 'online' : 'download',
      url: typeof candidate.url === 'string' ? candidate.url.trim() : '',
      method: candidate.method === 'post' ? 'post' : 'get',
      queryKey: typeof candidate.queryKey === 'string' ? candidate.queryKey.trim() : '',
      params: (candidate.params && typeof candidate.params === 'object') ? { ...candidate.params } : {},
      enabled: candidate.enabled !== false,
      builtin: candidate.builtin === true,
      pageTypes: Array.isArray(candidate.pageTypes) ? (candidate.pageTypes as SiteDefinition['pageTypes']) : undefined,
      legal: candidate.legal === true,
      note: typeof candidate.note === 'string' ? candidate.note : undefined,
    }
    if (!validateSite(site).valid || seen.has(site.id))
      continue
    seen.add(site.id)
    result.push(site)
  }
  return result.length > 0 ? result : cloneSites()
}

function normalizeHistory(raw: unknown, limit: number): HistoryEntry[] {
  if (!Array.isArray(raw))
    return []
  return raw
    .filter((item): item is HistoryEntry => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.query === 'string'))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit)
}

/** 兼容旧版本与损坏数据；后续版本升级在此处追加迁移步骤 */
export function normalizeSettings(input: unknown): Settings {
  const defaults = createDefaultSettings()
  if (!input || typeof input !== 'object')
    return defaults

  const raw = input as Partial<Settings>
  const historyLimit = clampNumber(raw.historyLimit, 0, 200, defaults.historyLimit)
  const rawVersion = typeof raw.settingsVersion === 'number' ? raw.settingsVersion : 1
  let sites = normalizeSites(raw.sites)
  let siteStats: Settings['siteStats'] = (raw.siteStats && typeof raw.siteStats === 'object') ? { ...raw.siteStats } : {}

  if (rawVersion < SETTINGS_VERSION) {
    // 旧版内置站点已被移除或迁移：替换为最新内置清单，保留用户自定义站点与仍有效站点的统计
    const freshDefaults = cloneSites()
    const defaultIds = new Set(freshDefaults.map(site => site.id))
    const customSites = sites.filter(site => !site.builtin && !defaultIds.has(site.id))
    sites = [...freshDefaults, ...customSites]
    const validIds = new Set(sites.map(site => site.id))
    siteStats = Object.fromEntries(Object.entries(siteStats).filter(([id]) => validIds.has(id)))
  }

  return {
    settingsVersion: SETTINGS_VERSION,
    enabled: raw.enabled !== false,
    uiMode: pickEnum(raw.uiMode, UI_MODES, defaults.uiMode),
    defaultCollapsed: raw.defaultCollapsed === true,
    theme: pickEnum(raw.theme, THEMES, defaults.theme),
    queryStrategy: pickEnum(raw.queryStrategy, STRATEGIES, defaults.queryStrategy),
    historyEnabled: raw.historyEnabled === true,
    historyLimit,
    failureThreshold: clampNumber(raw.failureThreshold, 1, 20, defaults.failureThreshold),
    sites,
    siteStats,
    history: normalizeHistory(raw.history, historyLimit),
  }
}

export async function loadSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(SETTINGS_KEY)
  const raw = stored[SETTINGS_KEY]
  const settings = normalizeSettings(raw)
  if (!raw || (raw as Settings).settingsVersion !== SETTINGS_VERSION)
    await saveSettings(settings)
  return settings
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const normalized = normalizeSettings(settings)
  await browser.storage.local.set({ [SETTINGS_KEY]: normalized })
  return normalized
}

export function watchSettings(listener: (settings: Settings) => void): () => void {
  const handler = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local' && SETTINGS_KEY in changes)
      listener(normalizeSettings(changes[SETTINGS_KEY].newValue))
  }
  browser.storage.onChanged.addListener(handler)
  return () => browser.storage.onChanged.removeListener(handler)
}

/** 合并导入配置时仅覆盖设置与站点，历史与统计按导入内容规整 */
export function parseImportedSettings(json: string): Settings {
  const parsed = JSON.parse(json) as unknown
  if (!parsed || typeof parsed !== 'object')
    throw new Error('配置文件格式不正确')
  const rawSites = (parsed as Partial<Settings>).sites
  if (!Array.isArray(rawSites) || rawSites.length === 0)
    throw new Error('配置文件中没有有效站点')
  const normalized = normalizeSettings(parsed)
  if (normalized.sites.length === 0)
    throw new Error('配置文件中没有有效站点')
  return normalized
}

export function getBuiltinSiteIds(): string[] {
  return DEFAULT_SITES.map(site => site.id)
}
