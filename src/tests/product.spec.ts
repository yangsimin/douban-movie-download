import { describe, expect, it, vi } from 'vitest'
import { buildQuery, createDefaultSettings, extractSubject, getSitesForPage, openSite, recordLaunch } from '~/core'
import { MOVIE_HTML } from '~/core/__tests__/fixtures'

describe('核心链路：识别 → 搜索词 → 跳转 → 统计', () => {
  it('从豆瓣电影页识别条目并打开 BT 世界网检索页', () => {
    const doc = new DOMParser().parseFromString(MOVIE_HTML, 'text/html')
    const url = 'https://movie.douban.com/subject/1234567/'
    const subject = extractSubject(doc, url)
    expect(subject).not.toBeNull()

    const settings = createDefaultSettings()
    const sites = getSitesForPage(settings.sites, subject!.pageType)
    const query = buildQuery(subject!, settings.queryStrategy)
    expect(query).toBe('示例影片 2020')

    const open = vi.spyOn(window, 'open').mockReturnValue({ opener: window } as unknown as Window)
    const target = sites.find(site => site.id === 'btsj6')!
    const result = openSite(target, query, doc)
    expect(result.ok).toBe(true)
    expect(open.mock.calls[0][0]).toContain('https://www.btsj6.com/?s=')
    open.mockRestore()

    const updated = recordLaunch(settings, { site: target, subject: subject!, query, ok: result.ok })
    expect(updated.siteStats[target.id].success).toBe(1)
  })
})
