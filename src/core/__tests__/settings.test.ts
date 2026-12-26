import { describe, expect, it } from 'vitest'
import { SETTINGS_KEY, SETTINGS_VERSION, createDefaultSettings, loadSettings, normalizeSettings, parseImportedSettings, saveSettings } from '../settings'

describe('normalizeSettings', () => {
  it('对空值与损坏数据回退默认配置', () => {
    expect(normalizeSettings(null).sites.length).toBe(8)
    expect(normalizeSettings(null).settingsVersion).toBe(SETTINGS_VERSION)
    expect(normalizeSettings({ uiMode: 'invalid', historyLimit: 999, failureThreshold: 0 }).uiMode).toBe('inline')
    expect(normalizeSettings({ historyLimit: 999, failureThreshold: 0 }).historyLimit).toBe(200)
    expect(normalizeSettings({ historyLimit: 999, failureThreshold: 0 }).failureThreshold).toBe(1)
  })

  it('过滤非法站点并保留自定义站点', () => {
    const normalized = normalizeSettings({
      settingsVersion: SETTINGS_VERSION,
      sites: [
        ...createDefaultSettings().sites,
        { id: 'bad', name: '危险', url: 'javascript:alert(1)', method: 'get', queryKey: 'q', params: {}, enabled: true, builtin: false },
        { id: 'custom', name: '自定义', url: 'https://example.com/s', method: 'get', queryKey: 'q', params: {}, enabled: true, builtin: false },
      ],
    })
    expect(normalized.sites.some(site => site.id === 'bad')).toBe(false)
    expect(normalized.sites.some(site => site.id === 'custom')).toBe(true)
  })

  it('v1 配置迁移：以新内置清单替换旧内置站点，保留自定义站点与有效统计', () => {
    const normalized = normalizeSettings({
      settingsVersion: 1,
      uiMode: 'floating',
      sites: [
        { id: 'bt-tt', name: 'BT天堂', category: 'download', url: 'https://www.bt-tt.com/e/search/', method: 'post', queryKey: 'keyboard', params: { show: 'title,newstext' }, enabled: true, builtin: true, pageTypes: ['movie'] },
        { id: 'libvio', name: 'LIBVIO', category: 'online', url: 'https://www.libvio.vip/search/-------------.html', method: 'get', queryKey: 'wd', params: {}, enabled: true, builtin: true, pageTypes: ['movie'] },
        { id: 'btsj6', name: 'BT世界网', category: 'download', url: 'https://www.btsj6.com', method: 'get', queryKey: 's', params: {}, enabled: true, builtin: true, pageTypes: ['movie'] },
        { id: 'custom', name: '自定义', category: 'online', url: 'https://example.com/s', method: 'get', queryKey: 'q', params: {}, enabled: true, builtin: false },
      ],
      siteStats: {
        'bt-tt': { success: 1, failure: 2, consecutiveFailure: 2 },
        'btsj6': { success: 2, failure: 0, consecutiveFailure: 0 },
        'custom': { success: 1, failure: 0, consecutiveFailure: 0 },
      },
    })

    expect(normalized.settingsVersion).toBe(SETTINGS_VERSION)
    expect(normalized.uiMode).toBe('floating')
    const ids = normalized.sites.map(site => site.id)
    expect(ids).not.toContain('bt-tt')
    expect(ids).not.toContain('libvio')
    expect(ids).toContain('btsj6')
    expect(ids).toContain('555dy')
    expect(ids).toContain('custom')

    expect(normalized.siteStats['bt-tt']).toBeUndefined()
    expect(normalized.siteStats.btsj6?.success).toBe(2)
    expect(normalized.siteStats.custom?.success).toBe(1)
  })
})

describe('parseImportedSettings', () => {
  it('解析合法配置并拒绝非法输入', () => {
    const exported = JSON.stringify(createDefaultSettings())
    expect(parseImportedSettings(exported).sites.length).toBe(8)
    expect(() => parseImportedSettings('{bad json')).toThrow()
    expect(() => parseImportedSettings('{"sites":[]}')).toThrow()
  })
})

describe('loadSettings / saveSettings', () => {
  it('持久化并读回配置', async () => {
    const defaults = createDefaultSettings()
    defaults.uiMode = 'floating'
    await saveSettings(defaults)
    const loaded = await loadSettings()
    expect(loaded.uiMode).toBe('floating')
    expect(SETTINGS_KEY).toBe('douban-entry-settings')
  })
})
