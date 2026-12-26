import fs from 'node:fs'
import path from 'node:path'
import { MOVIE_HTML } from '../src/core/__tests__/fixtures'
import { expect, extensionPath, isDevArtifact, test } from './fixtures'

test('manifest 遵循最小权限与条目页范围', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(extensionPath, 'manifest.json'), 'utf8')) as {
    permissions: string[]
    host_permissions: string[]
    content_scripts: Array<{ matches: string[] }>
  }
  expect(manifest.permissions).toContain('storage')
  expect(manifest.permissions).toContain('activeTab')
  expect(manifest.permissions).not.toContain('tabs')
  expect(manifest.host_permissions).not.toContain('*://*/*')
  expect(manifest.host_permissions.length).toBe(4)
  expect(manifest.content_scripts[0].matches.length).toBe(8)
})

test('popup 展示真实业务状态与配置入口', async ({ page, context, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dist/popup/index.html`)
  await expect(page.locator('h1')).toHaveText('豆瓣资源入口')
  await expect(page.getByText('启用条目页入口')).toBeVisible()
  await expect(page.getByText('行内紧凑条')).toBeVisible()
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: '打开配置中心' }).click()
  const optionsPage = await opened
  await expect(optionsPage.locator('h1')).toHaveText('豆瓣资源入口 · 配置中心')
})

test('options 展示站点管理、偏好与合规说明', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/dist/options/index.html`)
  await expect(page.locator('h1')).toHaveText('豆瓣资源入口 · 配置中心')
  await expect(page.getByText('站点管理 (8)')).toBeVisible()
  await expect(page.getByRole('button', { name: '+ 新增站点' })).toBeVisible()
  await expect(page.getByRole('button', { name: '添加合法入口预设' })).toBeVisible()
  await expect(page.getByText('偏好设置')).toBeVisible()
  await expect(page.getByText('数据与合规')).toBeVisible()
})

test('条目页识别标题并展示站点入口', async ({ page }, testInfo) => {
  testInfo.skip(!isDevArtifact(), '生产构建的 ShadowRoot 为 closed 模式')
  await page.route('https://movie.douban.com/subject/1234567/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: MOVIE_HTML })
  })
  await page.goto('https://movie.douban.com/subject/1234567/')
  await expect(page.locator('#douban-movie-download')).toBeVisible()
  await expect(page.getByText('马上下载:')).toBeVisible()
  await expect(page.getByText('在线观看:')).toBeVisible()
  await expect(page.getByRole('button', { name: 'BT世界网' })).toBeVisible()
  await expect(page.getByRole('button', { name: '555电影' })).toBeVisible()
  await page.getByRole('button', { name: '更多检索选项' }).click()
  await expect(page.getByText('示例影片 2020')).toBeVisible()
})

test('条目页配置入口经后台打开配置中心且无未捕获错误', async ({ page, context }, testInfo) => {
  testInfo.skip(!isDevArtifact(), '生产构建的 ShadowRoot 为 closed 模式')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('https://movie.douban.com/subject/1234567/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: MOVIE_HTML })
  })
  await page.goto('https://movie.douban.com/subject/1234567/')
  await page.getByRole('button', { name: '更多检索选项' }).click()
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: '配置站点' }).click()
  const optionsPage = await opened
  await expect(optionsPage.locator('h1')).toHaveText('豆瓣资源入口 · 配置中心')
  expect(errors).toEqual([])
})

test('条目页 555电影在新标签打开检索页且不误报拦截', async ({ page, context }, testInfo) => {
  testInfo.skip(!isDevArtifact(), '生产构建的 ShadowRoot 为 closed 模式')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('https://movie.douban.com/subject/1234567/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: MOVIE_HTML })
  })
  await page.goto('https://movie.douban.com/subject/1234567/')
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: '555电影' }).click()
  const target = await opened
  expect(target.url()).toContain('https://www.555dy1.com/vodsearch/')
  expect(target.url()).toContain('wd=')
  await page.waitForTimeout(300)
  await expect(page.locator('.feedback-inline')).toHaveCount(0)
  expect(errors).toEqual([])
})
