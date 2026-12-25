import { describe, expect, it } from 'vitest'
import { DEFAULT_SITES, LEGAL_SITE_PRESETS, cloneSites, getSitesForPage, validateSite } from '../sites'
import type { SiteDefinition } from '../types'

const base: SiteDefinition = {
  id: 'custom-1',
  name: '测试站点',
  category: 'download',
  url: 'https://example.com/search',
  method: 'get',
  queryKey: 'q',
  params: {},
  enabled: true,
  builtin: false,
}

describe('DEFAULT_SITES', () => {
  it('保留历史 9 个站点与参数', () => {
    expect(DEFAULT_SITES.length).toBe(9)
    expect(DEFAULT_SITES.filter(site => site.category === 'download').length).toBe(7)
    expect(DEFAULT_SITES.filter(site => site.category === 'online').length).toBe(2)
    const bt = DEFAULT_SITES.find(site => site.id === 'bt-tt')!
    expect(bt.method).toBe('post')
    expect(bt.queryKey).toBe('keyboard')
    expect(bt.params.show).toBe('title,newstext')
    expect(DEFAULT_SITES.find(site => site.id === 'movie-web')!.url).toContain('{query}')
  })

  it('克隆互不影响', () => {
    const copy = cloneSites()
    copy[0].name = 'changed'
    copy[0].params.show = 'changed'
    expect(DEFAULT_SITES[0].name).not.toBe('changed')
    expect(DEFAULT_SITES[0].params.show).not.toBe('changed')
  })

  it('提供合法入口预设', () => {
    expect(LEGAL_SITE_PRESETS.length).toBeGreaterThanOrEqual(3)
    expect(LEGAL_SITE_PRESETS.every(site => site.legal && site.enabled)).toBe(true)
  })
})

describe('validateSite', () => {
  it('接受合法 GET/POST 与 URL 模板', () => {
    expect(validateSite(base).valid).toBe(true)
    expect(validateSite({ ...base, url: 'https://example.com/browse/{query}', queryKey: '' }).valid).toBe(true)
    expect(validateSite({ ...base, method: 'post', params: { show: 'title' } }).valid).toBe(true)
  })

  it('拒绝危险协议与非法参数', () => {
    expect(validateSite({ ...base, url: 'javascript:alert(1)' }).valid).toBe(false)
    expect(validateSite({ ...base, url: 'data:text/html,test' }).valid).toBe(false)
    expect(validateSite({ ...base, queryKey: 'q<script>' }).valid).toBe(false)
    expect(validateSite({ ...base, url: 'not-a-url' }).valid).toBe(false)
    expect(validateSite({ ...base, name: '' }).valid).toBe(false)
  })
})

describe('getSitesForPage', () => {
  it('按启用状态与条目类型过滤', () => {
    expect(getSitesForPage(DEFAULT_SITES, 'movie').length).toBe(7)
    expect(getSitesForPage(DEFAULT_SITES, 'book').length).toBe(2)
    expect(getSitesForPage(DEFAULT_SITES, 'music').length).toBe(0)
    const disabled = cloneSites().map(site => ({ ...site, enabled: false }))
    expect(getSitesForPage(disabled, 'movie').length).toBe(0)
  })
})
