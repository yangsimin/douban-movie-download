import { describe, expect, it } from 'vitest'
import { getTotalLaunches, isSiteSuspect, recordLaunch, resetAllStats, resetSiteStat } from '../stats'
import { createDefaultSettings } from '../settings'
import type { SubjectInfo } from '../types'

const subject: SubjectInfo = { pageType: 'movie', title: '示例影片', aliases: [] }
const site = createDefaultSettings().sites[0]

describe('recordLaunch', () => {
  it('连续失败达到阈值后标记站点疑似失效，成功则清零', () => {
    let settings = createDefaultSettings()
    settings.failureThreshold = 2
    settings = recordLaunch(settings, { site, subject, query: '示例影片', ok: false })
    expect(isSiteSuspect(settings, site.id)).toBe(false)
    settings = recordLaunch(settings, { site, subject, query: '示例影片', ok: false })
    expect(isSiteSuspect(settings, site.id)).toBe(true)
    settings = recordLaunch(settings, { site, subject, query: '示例影片', ok: true })
    expect(isSiteSuspect(settings, site.id)).toBe(false)
    expect(settings.siteStats[site.id].success).toBe(1)
    expect(settings.siteStats[site.id].failure).toBe(2)
    expect(getTotalLaunches(settings)).toBe(1)
  })

  it('历史关闭时不记录历史；开启时受上限约束', () => {
    let settings = createDefaultSettings()
    settings.historyEnabled = true
    settings.historyLimit = 2
    for (let i = 0; i < 4; i++)
      settings = recordLaunch(settings, { site, subject, query: `示例影片 ${i}`, ok: true, timestamp: 1000 + i })
    expect(settings.history.length).toBe(2)
    expect(settings.history[0].query).toBe('示例影片 3')
  })

  it('重置单站与全部统计', () => {
    let settings = createDefaultSettings()
    settings.historyEnabled = true
    settings = recordLaunch(settings, { site, subject, query: '示例影片', ok: false })
    settings = resetSiteStat(settings, site.id)
    expect(settings.siteStats[site.id]).toBeUndefined()
    settings = recordLaunch(settings, { site, subject, query: '示例影片', ok: true })
    settings = resetAllStats(settings)
    expect(settings.history.length).toBe(0)
    expect(getTotalLaunches(settings)).toBe(0)
  })
})
