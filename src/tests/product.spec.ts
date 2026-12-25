import { describe, expect, it, vi } from 'vitest'
import { buildQuery, createDefaultSettings, extractSubject, getSitesForPage, openSite, recordLaunch } from '~/core'
import { MOVIE_HTML } from '~/core/__tests__/fixtures'

describe('核心链路：识别 → 搜索词 → 跳转 → 统计', () => {
  it('从豆瓣电影页识别条目并生成 POST 检索表单', () => {
    const doc = new DOMParser().parseFromString(MOVIE_HTML, 'text/html')
    const url = 'https://movie.douban.com/subject/1234567/'
    const subject = extractSubject(doc, url)
    expect(subject).not.toBeNull()

    const settings = createDefaultSettings()
    const sites = getSitesForPage(settings.sites, subject!.pageType)
    const query = buildQuery(subject!, settings.queryStrategy)
    expect(query).toBe('示例影片 2020')

    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {})
    const target = sites.find(site => site.method === 'post')!
    const result = openSite(target, query, doc)
    expect(result.ok).toBe(true)
    expect(doc.querySelector('form[action="https://www.bt-tt.com/e/search/"]')).not.toBeNull()
    submit.mockRestore()

    const updated = recordLaunch(settings, { site: target, subject: subject!, query, ok: result.ok })
    expect(updated.siteStats[target.id].success).toBe(1)
  })
})
