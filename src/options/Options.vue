<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import pkg from '../../package.json'
import {
  DEFAULT_SITES,
  LEGAL_SITE_PRESETS,
  QUERY_STRATEGY_LABELS,
  cloneSites,
  createDefaultSettings,
  isSiteSuspect,
  loadSettings,
  parseImportedSettings,
  resetAllStats,
  saveSettings,
  validateSite,
  watchSettings,
} from '~/core'
import type { PageType, QueryStrategy, Settings, SiteDefinition, ThemeMode, UiMode } from '~/core'

const settings = ref<Settings | null>(null)
const tab = ref<'sites' | 'preferences' | 'data'>('sites')
const status = ref<{ text: string; error?: boolean } | null>(null)
const editor = ref<SiteDefinition | null>(null)
const paramsText = ref('')
const editorError = ref('')
const importText = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
let statusTimer: number | undefined
let unwatch: (() => void) | undefined

const PAGE_TYPE_LABELS: Record<PageType, string> = {
  movie: '电影',
  book: '图书',
  music: '音乐',
  game: '游戏',
}
const PAGE_TYPES = Object.keys(PAGE_TYPE_LABELS) as PageType[]

const builtinIds = new Set(DEFAULT_SITES.map(site => site.id))
const exportJson = computed(() => settings.value ? JSON.stringify(settings.value, null, 2) : '')

function notify(text: string, error = false) {
  status.value = { text, error }
  window.clearTimeout(statusTimer)
  statusTimer = window.setTimeout(clearStatus, 4000)
}

function clearStatus() {
  status.value = null
}

async function persist(next: Settings, message?: string) {
  settings.value = await saveSettings(next)
  if (message)
    notify(message)
}

function update(patch: Partial<Settings>) {
  if (!settings.value)
    return
  persist({ ...settings.value, ...patch })
}

function openNew() {
  editor.value = {
    id: `custom-${Date.now()}`,
    name: '',
    category: 'download',
    url: '',
    method: 'get',
    queryKey: 'q',
    params: {},
    enabled: true,
    builtin: false,
  }
  paramsText.value = ''
  editorError.value = ''
}

function openEdit(site: SiteDefinition) {
  editor.value = { ...site, params: { ...site.params }, pageTypes: site.pageTypes ? [...site.pageTypes] : undefined }
  paramsText.value = Object.entries(site.params).map(([key, value]) => `${key}=${value}`).join('\n')
  editorError.value = ''
}

function parseParams(text: string): Record<string, string> | null {
  const params: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed)
      continue
    const index = trimmed.indexOf('=')
    if (index <= 0) {
      editorError.value = `固定参数格式应为 key=value：${trimmed}`
      return null
    }
    params[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim()
  }
  return params
}

function saveEditor() {
  if (!settings.value || !editor.value)
    return
  const params = parseParams(paramsText.value)
  if (!params)
    return
  const candidate: SiteDefinition = { ...editor.value, params }
  const validation = validateSite(candidate)
  if (!validation.valid) {
    editorError.value = validation.error || '站点配置无效'
    return
  }
  const exists = settings.value.sites.some(site => site.id === candidate.id)
  const sites = exists
    ? settings.value.sites.map(site => site.id === candidate.id ? candidate : site)
    : [...settings.value.sites, candidate]
  editor.value = null
  persist({ ...settings.value, sites }, exists ? '站点已更新' : '站点已添加')
}

function removeSite(site: SiteDefinition) {
  if (!settings.value)
    return
  if (!window.confirm(`确定删除站点「${site.name}」？`))
    return
  const sites = settings.value.sites.filter(item => item.id !== site.id)
  const siteStats = { ...settings.value.siteStats }
  delete siteStats[site.id]
  persist({ ...settings.value, sites, siteStats }, '站点已删除')
}

function moveSite(index: number, delta: number) {
  if (!settings.value)
    return
  const target = index + delta
  if (target < 0 || target >= settings.value.sites.length)
    return
  const sites = [...settings.value.sites]
  const [item] = sites.splice(index, 1)
  sites.splice(target, 0, item)
  persist({ ...settings.value, sites })
}

function toggleSite(site: SiteDefinition) {
  if (!settings.value)
    return
  const sites = settings.value.sites.map(item => item.id === site.id ? { ...item, enabled: !item.enabled } : item)
  persist({ ...settings.value, sites })
}

function togglePageType(site: SiteDefinition, pageType: PageType) {
  if (!editor.value)
    return
  const current = new Set(editor.value.pageTypes || PAGE_TYPES)
  if (current.has(pageType))
    current.delete(pageType)
  else
    current.add(pageType)
  editor.value.pageTypes = current.size === PAGE_TYPES.length ? undefined : Array.from(current)
}

function restoreBuiltins() {
  if (!settings.value)
    return
  const defaults = cloneSites()
  const custom = settings.value.sites.filter(site => !builtinIds.has(site.id) && site.id.startsWith('custom-'))
  persist({ ...settings.value, sites: [...defaults, ...custom] }, '已恢复默认站点')
}

function addLegalPresets() {
  if (!settings.value)
    return
  const existing = new Set(settings.value.sites.map(site => site.id))
  const additions = LEGAL_SITE_PRESETS.filter(site => !existing.has(site.id)).map(site => ({ ...site, params: { ...site.params } }))
  if (!additions.length) {
    notify('合法入口预设已全部添加')
    return
  }
  persist({ ...settings.value, sites: [...settings.value.sites, ...additions] }, `已添加 ${additions.length} 个合法入口预设`)
}

function exportConfig() {
  const blob = new Blob([exportJson.value], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `douban-entry-settings-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
  notify('配置已导出')
}

function importConfig() {
  try {
    const parsed = parseImportedSettings(importText.value)
    importText.value = ''
    persist(parsed, '配置已导入')
  }
  catch (error) {
    notify(error instanceof Error ? error.message : '导入失败', true)
  }
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file)
    return
  importText.value = await file.text()
  input.value = ''
  importConfig()
}

function clearHistoryAndStats() {
  if (!settings.value)
    return
  persist(resetAllStats(settings.value), '历史与统计已清空')
}

function resetEverything() {
  if (!window.confirm('确定恢复全部默认设置？自定义站点与历史将被清除。'))
    return
  persist(createDefaultSettings(), '已恢复全部默认设置')
}

onMounted(async () => {
  settings.value = await loadSettings()
  unwatch = watchSettings(next => (settings.value = next))
})

onUnmounted(() => {
  unwatch?.()
  window.clearTimeout(statusTimer)
})
</script>

<template>
  <main class="options">
    <header class="head">
      <div>
        <h1>豆瓣资源入口 · 配置中心</h1>
        <p>条目识别 · 站点管理 · 搜索词策略 · 本地数据</p>
      </div>
      <span class="version">v{{ pkg.version }}</span>
    </header>

    <div v-if="settings" class="layout">
      <nav class="tabs">
        <button type="button" :class="{ active: tab === 'sites' }" @click="tab = 'sites'">
          站点管理 ({{ settings.sites.length }})
        </button>
        <button type="button" :class="{ active: tab === 'preferences' }" @click="tab = 'preferences'">
          偏好设置
        </button>
        <button type="button" :class="{ active: tab === 'data' }" @click="tab = 'data'">
          数据与合规
        </button>
      </nav>

      <div v-if="status" class="status" :class="{ error: status.error }" role="status">
        {{ status.text }}
      </div>

      <!-- 站点管理 -->
      <section v-if="tab === 'sites'" class="panel">
        <div class="toolbar">
          <button type="button" class="primary" @click="openNew">
            + 新增站点
          </button>
          <button type="button" @click="addLegalPresets">
            添加合法入口预设
          </button>
          <button type="button" @click="restoreBuiltins">
            恢复默认站点
          </button>
        </div>
        <p class="note">
          站点仅用于新标签检索跳转；连续点击失败达到阈值后会在条目页标灰提示，可在条目页点击「!」重置。URL 支持 <code>{query}</code> 路径占位符。
        </p>

        <div class="site-list">
          <div v-for="(site, index) in settings.sites" :key="site.id" class="site-row" :class="{ off: !site.enabled }">
            <div class="site-info">
              <div class="site-line">
                <strong>{{ site.name }}</strong>
                <span class="tag">{{ site.category === 'download' ? '下载' : '在线' }}</span>
                <span v-if="site.legal" class="tag legal">合法入口</span>
                <span v-if="site.builtin" class="tag muted">内置</span>
                <span v-if="isSiteSuspect(settings, site.id)" class="tag warn">疑似失效</span>
              </div>
              <code class="site-url">{{ site.method.toUpperCase() }} {{ site.url }}</code>
              <span class="site-meta">
                搜索词参数：{{ site.queryKey || 'URL 模板 {query}' }}
                <template v-if="site.pageTypes?.length"> · 适用：{{ site.pageTypes.map(t => PAGE_TYPE_LABELS[t]).join('、') }}</template>
                <template v-if="site.note"> · {{ site.note }}</template>
              </span>
            </div>
            <div class="site-ops">
              <label class="enable">
                <input type="checkbox" :checked="site.enabled" @change="toggleSite(site)">
                启用
              </label>
              <button type="button" title="上移" :disabled="index === 0" @click="moveSite(index, -1)">
                ↑
              </button>
              <button type="button" title="下移" :disabled="index === settings.sites.length - 1" @click="moveSite(index, 1)">
                ↓
              </button>
              <button type="button" @click="openEdit(site)">
                编辑
              </button>
              <button type="button" class="danger" @click="removeSite(site)">
                删除
              </button>
            </div>
          </div>
        </div>

        <div v-if="editor" class="editor" role="dialog" aria-label="站点编辑">
          <h2>{{ settings.sites.some(s => s.id === editor?.id) ? '编辑站点' : '新增站点' }}</h2>
          <div class="form-grid">
            <label>名称<input v-model="editor.name" type="text" placeholder="例如：某检索站"></label>
            <label>分类
              <select v-model="editor.category">
                <option value="download">下载</option>
                <option value="online">在线观看 / 阅读</option>
              </select>
            </label>
            <label>请求方式
              <select v-model="editor.method">
                <option value="get">GET</option>
                <option value="post">POST</option>
              </select>
            </label>
            <label>URL（可含 {query}）<input v-model="editor.url" type="text" placeholder="https://example.com/search"></label>
            <label>搜索词参数名<input v-model="editor.queryKey" type="text" placeholder="q（URL 含 {query} 时可留空）"></label>
            <label>备注<input v-model="editor.note" type="text" placeholder="可选说明"></label>
          </div>
          <div class="field-block">
            <span class="field-title">适用条目类型（全不选表示全部）</span>
            <div class="checkbox-row">
              <label v-for="type in PAGE_TYPES" :key="type" class="checkbox">
                <input
                  type="checkbox"
                  :checked="!editor.pageTypes || editor.pageTypes.includes(type)"
                  @change="togglePageType(editor, type)"
                >
                {{ PAGE_TYPE_LABELS[type] }}
              </label>
            </div>
          </div>
          <label class="field-block">
            <span class="field-title">固定参数（每行 key=value，可选）</span>
            <textarea v-model="paramsText" rows="3" placeholder="show=title,newstext&#10;searchType=影视搜索" />
          </label>
          <label class="checkbox">
            <input v-model="editor.legal" type="checkbox">
            标记为合法发行 / 公共领域 / 馆藏入口
          </label>
          <p v-if="editorError" class="error-text">
            {{ editorError }}
          </p>
          <div class="editor-actions">
            <button type="button" class="primary" @click="saveEditor">
              保存
            </button>
            <button type="button" @click="editor = null">
              取消
            </button>
          </div>
        </div>
      </section>

      <!-- 偏好设置 -->
      <section v-else-if="tab === 'preferences'" class="panel">
        <div class="pref-list">
          <label class="pref-row">
            <span><strong>启用条目页入口</strong><small>关闭后不再在豆瓣条目页注入界面</small></span>
            <input type="checkbox" :checked="settings.enabled" @change="update({ enabled: ($event.target as HTMLInputElement).checked })">
          </label>
          <label class="pref-row">
            <span><strong>入口形态</strong><small>行内紧凑条插入标题下方；右下悬浮不占用正文</small></span>
            <select :value="settings.uiMode" @change="update({ uiMode: ($event.target as HTMLSelectElement).value as UiMode })">
              <option value="inline">行内紧凑条</option>
              <option value="floating">右下悬浮</option>
            </select>
          </label>
          <label class="pref-row">
            <span><strong>默认折叠</strong><small>打开条目页时先显示入口标题条</small></span>
            <input type="checkbox" :checked="settings.defaultCollapsed" @change="update({ defaultCollapsed: ($event.target as HTMLInputElement).checked })">
          </label>
          <label class="pref-row">
            <span><strong>主题</strong><small>跟随系统自动适配豆瓣深浅色</small></span>
            <select :value="settings.theme" @change="update({ theme: ($event.target as HTMLSelectElement).value as ThemeMode })">
              <option value="auto">跟随系统</option>
              <option value="light">浅色</option>
              <option value="dark">深色</option>
            </select>
          </label>
          <label class="pref-row">
            <span><strong>默认搜索词策略</strong><small>条目页可即时切换其他策略或手动编辑</small></span>
            <select :value="settings.queryStrategy" @change="update({ queryStrategy: ($event.target as HTMLSelectElement).value as QueryStrategy })">
              <option v-for="(label, key) in QUERY_STRATEGY_LABELS" :key="key" :value="key">{{ label }}</option>
            </select>
          </label>
          <label class="pref-row">
            <span><strong>启用本地检索历史</strong><small>默认关闭；仅存本地、不上传，可随时清空</small></span>
            <input type="checkbox" :checked="settings.historyEnabled" @change="update({ historyEnabled: ($event.target as HTMLInputElement).checked })">
          </label>
          <label class="pref-row">
            <span><strong>历史保留条数</strong><small>0 ~ 200 条，超出自动丢弃最旧记录</small></span>
            <input
              type="number"
              min="0"
              max="200"
              :value="settings.historyLimit"
              @change="update({ historyLimit: Number(($event.target as HTMLInputElement).value) })"
            >
          </label>
          <label class="pref-row">
            <span><strong>站点失效阈值</strong><small>连续失败达到该次数时在条目页标灰，1 ~ 20 次</small></span>
            <input
              type="number"
              min="1"
              max="20"
              :value="settings.failureThreshold"
              @change="update({ failureThreshold: Number(($event.target as HTMLInputElement).value) })"
            >
          </label>
        </div>
      </section>

      <!-- 数据与合规 -->
      <section v-else class="panel">
        <div class="toolbar">
          <button type="button" class="primary" @click="exportConfig">
            导出配置 JSON
          </button>
          <button type="button" @click="fileInput?.click()">
            导入配置文件
          </button>
          <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onFileChange">
          <button type="button" @click="clearHistoryAndStats">
            清空历史与统计
          </button>
          <button type="button" class="danger" @click="resetEverything">
            恢复全部默认
          </button>
        </div>
        <label class="field-block">
          <span class="field-title">或粘贴 JSON 配置后导入</span>
          <textarea v-model="importText" rows="5" placeholder="{&quot;settingsVersion&quot;:1,&quot;sites&quot;:[...]}" />
        </label>
        <button type="button" :disabled="!importText.trim()" @click="importConfig">
          解析并导入
        </button>

        <div class="compliance">
          <h2>合规与隐私说明</h2>
          <ul>
            <li>本扩展仅承担「条目识别 → 搜索词构造 → 新标签跳转」中转职责，不抓取目标站结果、不提供资源内容、不绕过登录或付费限制。</li>
            <li>默认站点清单来自项目历史配置，部分站点涉及版权敏感内容；使用前请自行确认合法性并遵守所在地法律与站点条款。</li>
            <li>如需公开发布到应用商店，须先替换为合法发行 / 公共领域 / 馆藏入口并更新商店描述与权限声明。</li>
            <li>所有配置、历史与统计仅保存在浏览器本地，不发起数据上报与站点主动探测；权限仅包含 <code>storage</code>、<code>activeTab</code> 与豆瓣域主机权限。</li>
          </ul>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.options {
  --fg: #1f2937;
  --muted: #6b7280;
  --border: #e5e7eb;
  --surface: #ffffff;
  --surface-soft: #f8fafc;
  --accent: #0f766e;
  --accent-soft: #e6f4f1;
  --danger: #b91c1c;
  --warn: #b45309;

  min-height: 100vh;
  box-sizing: border-box;
  padding: 24px;
  background: var(--surface-soft);
  color: var(--fg);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
  font-size: 13px;
}

@media (prefers-color-scheme: dark) {
  .options {
    --fg: #e5e7eb;
    --muted: #9ca3af;
    --border: #374151;
    --surface: #1f2937;
    --surface-soft: #111827;
    --accent: #2dd4bf;
    --accent-soft: #134e4a;
    --danger: #fca5a5;
    --warn: #fcd34d;
  }
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 960px;
  margin: 0 auto 18px;
}

h1 {
  margin: 0;
  font-size: 20px;
}

.head p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.version {
  padding: 3px 9px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 11px;
  font-weight: 600;
}

.layout {
  max-width: 960px;
  margin: 0 auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
}

.tabs {
  display: flex;
  gap: 4px;
  padding: 8px 12px 0;
  border-bottom: 1px solid var(--border);
  background: var(--surface-soft);
}

.tabs button {
  padding: 8px 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font: inherit;
  cursor: pointer;
}

.tabs button.active {
  color: var(--accent);
  border-bottom-color: var(--accent);
  font-weight: 600;
}

.status {
  margin: 12px 16px 0;
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
}

.status.error {
  background: #fee2e2;
  color: var(--danger);
}

.panel {
  padding: 16px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

button {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--fg);
  font: inherit;
  cursor: pointer;
}

button:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

button.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
  font-weight: 600;
}

button.primary:hover {
  opacity: 0.9;
  color: #fff;
}

button.danger {
  color: var(--danger);
}

.note {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--surface-soft);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
}

.site-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.site-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
}

.site-row.off {
  opacity: 0.6;
}

.site-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.site-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.tag {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 10px;
}

.tag.muted {
  background: var(--surface-soft);
  color: var(--muted);
}

.tag.legal {
  background: #dcfce7;
  color: #166534;
}

.tag.warn {
  background: #fef3c7;
  color: var(--warn);
}

.site-url,
.site-meta {
  color: var(--muted);
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.site-ops {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.site-ops button {
  padding: 4px 8px;
  font-size: 11px;
}

.enable {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--muted);
  cursor: pointer;
}

.editor {
  margin-top: 16px;
  padding: 14px;
  border: 1px solid var(--accent);
  border-radius: 8px;
  background: var(--surface-soft);
}

.editor h2,
.compliance h2 {
  margin: 0 0 12px;
  font-size: 15px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

input[type="text"],
input[type="number"],
select,
textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--fg);
  font: inherit;
  font-size: 12px;
}

.field-block {
  display: block;
  margin: 10px 0;
}

.field-title {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
}

.checkbox-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.checkbox {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}

.checkbox input {
  width: auto;
}

.editor-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.error-text {
  margin: 8px 0 0;
  color: var(--danger);
  font-size: 12px;
}

.pref-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 4px;
  border-bottom: 1px solid var(--border);
  flex-direction: row;
}

.pref-row span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pref-row small {
  color: var(--muted);
  font-size: 11px;
}

.pref-row select,
.pref-row input[type="number"] {
  width: 180px;
  flex: none;
}

.pref-row input[type="checkbox"] {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
}

.compliance {
  margin-top: 20px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-soft);
}

.compliance ul {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
  line-height: 1.8;
  font-size: 12px;
}
</style>
