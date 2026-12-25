import type { HistoryEntry, Settings, SiteDefinition, SiteStat, SubjectInfo } from './types'

export interface LaunchRecord {
  site: SiteDefinition
  subject: SubjectInfo
  query: string
  ok: boolean
  timestamp?: number
}

export function isSiteSuspect(settings: Settings, siteId: string): boolean {
  const stat = settings.siteStats[siteId]
  return Boolean(stat && stat.consecutiveFailure >= settings.failureThreshold)
}

export function recordLaunch(settings: Settings, record: LaunchRecord): Settings {
  const timestamp = record.timestamp ?? Date.now()
  const previous: SiteStat = settings.siteStats[record.site.id] || {
    success: 0,
    failure: 0,
    consecutiveFailure: 0,
  }
  const nextStat: SiteStat = {
    success: previous.success + (record.ok ? 1 : 0),
    failure: previous.failure + (record.ok ? 0 : 1),
    consecutiveFailure: record.ok ? 0 : previous.consecutiveFailure + 1,
    lastUsed: timestamp,
  }

  let history = settings.history
  if (settings.historyEnabled && settings.historyLimit > 0) {
    const entry: HistoryEntry = {
      id: `${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp,
      pageType: record.subject.pageType,
      title: record.subject.title,
      query: record.query,
      siteId: record.site.id,
      siteName: record.site.name,
      category: record.site.category,
    }
    history = [entry, ...history].slice(0, settings.historyLimit)
  }

  return {
    ...settings,
    siteStats: { ...settings.siteStats, [record.site.id]: nextStat },
    history,
  }
}

export function resetSiteStat(settings: Settings, siteId: string): Settings {
  const siteStats = { ...settings.siteStats }
  delete siteStats[siteId]
  return { ...settings, siteStats }
}

export function resetAllStats(settings: Settings): Settings {
  return { ...settings, siteStats: {}, history: [] }
}

export function getTotalLaunches(settings: Settings): number {
  return Object.values(settings.siteStats).reduce((sum, stat) => sum + stat.success, 0)
}
