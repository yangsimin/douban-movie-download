import { describe, expect, it, vi } from 'vitest'
import { buildGetUrl, createLaunchForm, openSite } from '../launch'
import type { SiteDefinition } from '../types'

const getSite: SiteDefinition = {
  id: 'get-site',
  name: 'GET 站点',
  category: 'download',
  url: 'https://example.com/search',
  method: 'get',
  queryKey: 'q',
  params: { type: 'movie' },
  enabled: true,
  builtin: false,
}

const postSite: SiteDefinition = {
  id: 'post-site',
  name: 'POST 站点',
  category: 'download',
  url: 'https://example.com/e/search/',
  method: 'post',
  queryKey: 'keyboard',
  params: { show: 'title' },
  enabled: true,
  builtin: false,
}

describe('buildGetUrl', () => {
  it('编码搜索词并附带固定参数', () => {
    const url = new URL(buildGetUrl(getSite, '示例 影片&2020'))
    expect(url.searchParams.get('q')).toBe('示例 影片&2020')
    expect(url.searchParams.get('type')).toBe('movie')
  })

  it('支持 URL 路径模板', () => {
    const template: SiteDefinition = { ...getSite, url: 'https://example.com/browse/{query}', queryKey: '', params: {} }
    expect(buildGetUrl(template, '示例 影片')).toBe('https://example.com/browse/%E7%A4%BA%E4%BE%8B%20%E5%BD%B1%E7%89%87')
  })
})

describe('createLaunchForm', () => {
  it('构造隐藏 POST 表单并包含查询字段', () => {
    const form = createLaunchForm(postSite, '示例影片', document)
    expect(form.getAttribute('action')).toBe('https://example.com/e/search/')
    expect(form.getAttribute('method')).toBe('post')
    expect(form.getAttribute('target')).toBe('_blank')
    expect(form.hidden).toBe(true)
    const values = Object.fromEntries(Array.from(form.querySelectorAll('input')).map(input => [input.name, input.value]))
    expect(values).toEqual({ show: 'title', keyboard: '示例影片' })
  })
})

describe('openSite', () => {
  it('GET 成功时打开新标签页并切断 opener', () => {
    const win = { opener: window } as unknown as Window
    const open = vi.spyOn(window, 'open').mockReturnValue(win)
    expect(openSite(getSite, '示例影片').ok).toBe(true)
    expect(open).toHaveBeenCalledOnce()
    expect(open.mock.calls[0]).toHaveLength(2)
    expect(win.opener).toBeNull()
    open.mockRestore()
  })

  it('GET 被拦截时返回 blocked 提示', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const result = openSite(getSite, '示例影片')
    expect(result.ok).toBe(false)
    expect(result.blocked).toBe(true)
    open.mockRestore()
  })

  it('拒绝非法站点与空搜索词', () => {
    const open = vi.spyOn(window, 'open')
    expect(openSite({ ...getSite, url: 'javascript:alert(1)' }, '示例影片').ok).toBe(false)
    expect(openSite(getSite, '   ').ok).toBe(false)
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })
})
