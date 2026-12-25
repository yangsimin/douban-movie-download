import { describe, expect, it } from 'vitest'
import { SETTINGS_KEY, createDefaultSettings, loadSettings, normalizeSettings, parseImportedSettings, saveSettings } from '../settings'

describe('normalizeSettings', () => {
  it('对空值与损坏数据回退默认配置', () => {
    expect(normalizeSettings(null).sites.length).toBe(9)
    expect(normalizeSettings({ uiMode: 'invalid', historyLimit: 999, failureThreshold: 0 }).uiMode).toBe('inline')
    expect(normalizeSettings({ historyLimit: 999, failureThreshold: 0 }).historyLimit).toBe(200)
    expect(normalizeSettings({ historyLimit: 999, failureThreshold: 0 }).failureThreshold).toBe(1)
  })

  it('过滤非法站点并保留自定义站点', () => {
    const normalized = normalizeSettings({
      sites: [
        ...createDefaultSettings().sites,
        { id: 'bad', name: '危险', url: 'javascript:alert(1)', method: 'get', queryKey: 'q', params: {}, enabled: true, builtin: false },
        { id: 'custom', name: '自定义', url: 'https://example.com/s', method: 'get', queryKey: 'q', params: {}, enabled: true, builtin: false },
      ],
    })
    expect(normalized.sites.some(site => site.id === 'bad')).toBe(false)
    expect(normalized.sites.some(site => site.id === 'custom')).toBe(true)
  })
})

describe('parseImportedSettings', () => {
  it('解析合法配置并拒绝非法输入', () => {
    const exported = JSON.stringify(createDefaultSettings())
    expect(parseImportedSettings(exported).sites.length).toBe(9)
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
