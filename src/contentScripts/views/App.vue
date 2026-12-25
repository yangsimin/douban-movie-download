<script setup lang="ts">
import 'uno.css'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { getHost, hideOnPage, isHiddenOnPage, placeHost } from '../host'
import { watchRouteChanges } from '../route'
import {
  buildQuery,
  copyText,
  detectPageType,
  extractSubject,
  getQueryOptions,
  getSitesForPage,
  isSiteSuspect,
  openSite,
  recordLaunch,
  resetSiteStat,
  sanitizeQuery,
  saveSettings,
  watchSettings,
} from '~/core'
import type { QueryOption, Settings, SiteDefinition, SubjectInfo, ThemeMode } from '~/core'

const props = defineProps<{
  initialSettings: Settings
  initialSubject: SubjectInfo | null
}>()

const settings = ref<Settings>(props.initialSettings)
const subject = ref<SubjectInfo | null>(props.initialSubject)
const collapsed = ref(settings.value.defaultCollapsed)
const showAdvanced = ref(false)
const manualMode = ref(false)
const manualTitle = ref('')
const customQuery = ref('')
const strategy = ref(settings.value.queryStrategy)
const feedback = ref<{ type: 'error' | 'info'; text: string } | null>(null)
const systemDark = ref(false)
let feedbackTimer: number | undefined
let unwatchSettings: (() => void) | undefined
let unwatchRoute: (() => void) | undefined

const themeClass = computed(() => {
  const theme: ThemeMode = settings.value.theme
  if (theme === 'auto')
    return systemDark.value ? 'theme-dark' : 'theme-light'
  return theme === 'dark' ? 'theme-dark' : 'theme-light'
})

const currentSubject = computed<SubjectInfo | null>(() => {
  if (manualMode.value) {
    const title = sanitizeQuery(manualTitle.value)
    if (!title)
      return null
    return {
      pageType: detectPageType(location.href) || 'movie',
      title,
      aliases: [],
    }
  }
  return subject.value
})

const queryOptions = computed(() => currentSubject.value ? getQueryOptions(currentSubject.value) : [])
const query = computed(() => {
  if (customQuery.value)
    return sanitizeQuery(customQuery.value)
  return currentSubject.value ? buildQuery(currentSubject.value, strategy.value) : ''
})
const sites = computed(() => currentSubject.value ? getSitesForPage(settings.value.sites, currentSubject.value.pageType) : [])
const groups = computed(() => [
  { key: 'download', label: '马上下载', sites: sites.value.filter(site => site.category === 'download') },
  { key: 'online', label: '在线观看', sites: sites.value.filter(site => site.category === 'online') },
].filter(group => group.sites.length > 0))

const lastReuse = computed(() => {
  const current = currentSubject.value
  if (!current)
    return null
  const entry = settings.value.history.find(item => item.title === current.title && item.pageType === current.pageType)
  if (!entry)
    return null
  const site = settings.value.sites.find(item => item.id === entry.siteId && item.enabled)
  return site ? { site, query: entry.query } : null
})

function notify(text: string, type: 'error' | 'info' = 'info') {
  feedback.value = { text, type }
  window.clearTimeout(feedbackTimer)
  feedbackTimer = window.setTimeout(clearFeedback, 4500)
}

function clearFeedback() {
  feedback.value = null
}

async function persist(next: Settings) {
  settings.value = await saveSettings(next)
}

function suspect(site: SiteDefinition): boolean {
  return isSiteSuspect(settings.value, site.id)
}

async function handleSiteClick(site: SiteDefinition) {
  if (!currentSubject.value)
    return
  const result = openSite(site, query.value)
  if (!result.ok)
    notify(result.error || '打开检索页失败', 'error')
  await persist(recordLaunch(settings.value, { site, subject: currentSubject.value, query: query.value, ok: result.ok }))
}

async function handleReuse() {
  if (!lastReuse.value || !currentSubject.value)
    return
  const { site, query } = lastReuse.value
  const result = openSite(site, query)
  if (!result.ok)
    notify(result.error || '打开检索页失败', 'error')
  await persist(recordLaunch(settings.value, { site, subject: currentSubject.value, query, ok: result.ok }))
}

function handleOptionClick(option: QueryOption) {
  if (option.strategy) {
    strategy.value = option.strategy
  }
  else {
    customQuery.value = option.query
    notify(`已切换为：${option.label}`)
  }
}

async function handleCopy() {
  const ok = await copyText(query.value)
  notify(ok ? '搜索词已复制' : '复制失败，请手动选择文本', ok ? 'info' : 'error')
}

async function handleResetSite(site: SiteDefinition) {
  await persist(resetSiteStat(settings.value, site.id))
  notify(`已重置「${site.name}」的失效标记`)
}

function handleRetry() {
  subject.value = extractSubject(document, location.href)
  if (subject.value)
    notify('已重新识别条目')
  else
    notify('仍未识别到标题，可手动输入', 'error')
}

function handleManual() {
  manualMode.value = true
  if (!sanitizeQuery(manualTitle.value))
    notify('请输入标题后再使用', 'error')
}

function handleOpenOptions() {
  browser.runtime.openOptionsPage()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !collapsed.value)
    collapsed.value = true
}

function handleMediaChange(event: MediaQueryListEvent) {
  systemDark.value = event.matches
}

watch(strategy, (value) => {
  customQuery.value = ''
  settings.value = { ...settings.value, queryStrategy: value }
  persist(settings.value)
})

function handleRouteChange(url: string) {
  subject.value = extractSubject(document, url)
  manualMode.value = false
  manualTitle.value = ''
  customQuery.value = ''
  showAdvanced.value = false
  collapsed.value = settings.value.defaultCollapsed
  const host = getHost()
  if (host) {
    if (isHiddenOnPage())
      host.remove()
    else
      placeHost(host, settings.value.uiMode)
  }
}

onMounted(() => {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  systemDark.value = media.matches
  media.addEventListener('change', handleMediaChange)
  document.addEventListener('keydown', handleKeydown)
  unwatchSettings = watchSettings((next) => {
    settings.value = next
    const host = getHost()
    if (host)
      placeHost(host, next.uiMode)
  })
  unwatchRoute = watchRouteChanges(handleRouteChange)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  unwatchSettings?.()
  unwatchRoute?.()
  window.clearTimeout(feedbackTimer)
})
</script>

<template>
  <div class="entry-root" :class="[themeClass, { 'is-collapsed': collapsed }]">
    <header class="entry-head">
      <button class="entry-brand" type="button" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
        <span class="entry-dot" />
        <span>资源入口</span>
        <span v-if="sites.length" class="entry-count">{{ sites.length }}</span>
        <span v-if="collapsed && currentSubject" class="entry-mini-title">{{ currentSubject.title }}</span>
      </button>
      <div class="entry-actions">
        <button class="icon-btn" type="button" title="配置站点与偏好" aria-label="配置" @click="handleOpenOptions">
          ⚙
        </button>
        <button class="icon-btn" type="button" title="仅在本页隐藏" aria-label="本页隐藏" @click="hideOnPage">
          ✕
        </button>
      </div>
    </header>

    <div v-if="!collapsed" class="entry-body">
      <div v-if="currentSubject" class="query-row">
        <span class="query-label">搜索词</span>
        <code class="query-value" :title="query">{{ query }}</code>
        <button class="mini-btn" type="button" @click="handleCopy">
          复制
        </button>
        <button class="mini-btn" type="button" :aria-expanded="showAdvanced" @click="showAdvanced = !showAdvanced">
          {{ showAdvanced ? '收起' : '编辑' }}
        </button>
        <button
          v-if="lastReuse"
          class="mini-btn"
          type="button"
          :title="`复用上次使用的站点：${lastReuse.site.name}`"
          @click="handleReuse"
        >
          复用上次
        </button>
      </div>

      <div v-if="showAdvanced && currentSubject" class="advanced-panel">
        <div v-if="subject" class="meta-line">
          <span v-if="subject.year">年份 {{ subject.year }}</span>
          <span v-if="subject.originalTitle">原名 {{ subject.originalTitle }}</span>
          <span v-if="subject.author">作者/导演 {{ subject.author }}</span>
          <span v-if="subject.isbn">ISBN {{ subject.isbn }}</span>
          <span v-if="!subject.year && !subject.originalTitle && !subject.author && !subject.isbn">已识别标题：{{ subject.title }}</span>
        </div>
        <div v-if="queryOptions.length" class="strategy-row">
          <button
            v-for="option in queryOptions"
            :key="option.key"
            class="strategy-btn"
            :class="{ active: option.strategy ? (!customQuery && strategy === option.strategy) : customQuery === option.query }"
            type="button"
            @click="handleOptionClick(option)"
          >
            {{ option.label }}
          </button>
        </div>
        <input
          v-model="customQuery"
          class="query-input"
          type="text"
          maxlength="200"
          placeholder="自定义搜索词（留空则使用上方策略）"
        >
      </div>

      <div v-if="feedback" class="feedback" :class="feedback.type" role="status">
        {{ feedback.text }}
      </div>

      <template v-if="currentSubject">
        <div v-if="!groups.length" class="empty-tip">
          当前条目没有可用站点，<button class="link-btn" type="button" @click="handleOpenOptions">
            去配置
          </button>
        </div>
        <section v-for="group in groups" :key="group.key" class="group">
          <div class="group-title">
            {{ group.label }}
          </div>
          <div class="site-grid">
            <button
              v-for="site in group.sites"
              :key="site.id"
              class="site-btn"
              :class="{ 'is-suspect': suspect(site) }"
              type="button"
              :title="suspect(site) ? '连续失败，可能已失效；点击右侧 ! 重置' : site.note || `在新标签打开 ${site.name}`"
              @click="handleSiteClick(site)"
            >
              <span class="site-name">{{ site.name }}</span>
              <span v-if="site.legal" class="legal-badge">正版</span>
              <span
                v-if="suspect(site)"
                class="suspect-badge"
                role="button"
                title="重置失效标记"
                @click.stop="handleResetSite(site)"
              >!</span>
            </button>
          </div>
        </section>
      </template>

      <div v-else class="fallback-panel">
        <p class="fallback-title">
          未能识别当前条目标题
        </p>
        <div class="fallback-row">
          <button class="mini-btn" type="button" @click="handleRetry">
            重试识别
          </button>
          <input
            v-model="manualTitle"
            class="query-input"
            type="text"
            maxlength="200"
            placeholder="或手动输入标题"
            @keydown.enter="handleManual"
          >
          <button class="mini-btn primary" type="button" @click="handleManual">
            使用
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
:host {
  all: initial;
  display: block;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 12px;
  line-height: 1.5;
  color: var(--fg);
}

.entry-host-inline {
  position: relative;
  z-index: 100;
  margin: 6px 0 10px;
  max-width: 760px;
}

.entry-host-floating {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 2147483000;
  width: 320px;
  max-width: calc(100vw - 24px);
}

.entry-root {
  --fg: #1f2937;
  --muted: #6b7280;
  --border: #e5e7eb;
  --surface: #ffffff;
  --surface-soft: #f8fafc;
  --accent: #0f766e;
  --accent-soft: #e6f4f1;
  --accent-fg: #ffffff;
  --warn-bg: #fef3c7;
  --warn-fg: #92400e;
  --error-bg: #fee2e2;
  --error-fg: #991b1b;
  --shadow: 0 6px 20px rgba(15, 23, 42, 0.12);

  background: var(--surface);
  color: var(--fg);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow);
  overflow: hidden;
}

.entry-host-inline .entry-root {
  box-shadow: none;
  border-radius: 8px;
}

.entry-root.theme-dark {
  --fg: #e5e7eb;
  --muted: #9ca3af;
  --border: #374151;
  --surface: #1f2937;
  --surface-soft: #111827;
  --accent: #2dd4bf;
  --accent-soft: #134e4a;
  --accent-fg: #042f2e;
  --warn-bg: #78350f;
  --warn-fg: #fde68a;
  --error-bg: #7f1d1d;
  --error-fg: #fecaca;
  --shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}

.entry-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--border);
}

.entry-root.is-collapsed .entry-head {
  border-bottom: none;
}

.entry-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  color: var(--fg);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 0;
  min-width: 0;
}

.entry-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
  flex: none;
}

.entry-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 10px;
  font-weight: 600;
}

.entry-mini-title {
  color: var(--muted);
  font-weight: 400;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.icon-btn,
.mini-btn,
.strategy-btn,
.link-btn {
  border: 1px solid transparent;
  border-radius: 5px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.icon-btn {
  width: 24px;
  height: 24px;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover,
.mini-btn:hover,
.strategy-btn:hover {
  background: var(--accent-soft);
  color: var(--accent);
}

.entry-body {
  padding: 8px 10px 10px;
}

.query-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.query-label {
  color: var(--muted);
  font-size: 11px;
  flex: none;
}

.query-value {
  flex: 1;
  min-width: 120px;
  padding: 3px 7px;
  border-radius: 5px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  color: var(--fg);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mini-btn {
  padding: 3px 8px;
  font-size: 11px;
  border-color: var(--border);
  color: var(--fg);
  flex: none;
}

.mini-btn.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-fg);
}

.mini-btn.primary:hover {
  opacity: 0.9;
  color: var(--accent-fg);
}

.advanced-panel {
  padding: 8px;
  margin-bottom: 8px;
  border-radius: 6px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  color: var(--muted);
  font-size: 11px;
  margin-bottom: 8px;
}

.strategy-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
}

.strategy-btn {
  padding: 2px 7px;
  font-size: 11px;
  border-color: var(--border);
  color: var(--fg);
}

.strategy-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-fg);
}

.query-input {
  width: 100%;
  box-sizing: border-box;
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface);
  color: var(--fg);
  font: inherit;
  font-size: 11px;
}

.query-input:focus {
  outline: 2px solid var(--accent);
  outline-offset: -1px;
}

.feedback {
  padding: 5px 8px;
  margin-bottom: 8px;
  border-radius: 5px;
  font-size: 11px;
}

.feedback.error {
  background: var(--error-bg);
  color: var(--error-fg);
}

.feedback.info {
  background: var(--accent-soft);
  color: var(--accent);
}

.group + .group {
  margin-top: 8px;
}

.group-title {
  color: var(--muted);
  font-size: 11px;
  margin-bottom: 4px;
}

.site-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.site-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border: 1px solid var(--accent);
  border-radius: 5px;
  background: var(--accent);
  color: var(--accent-fg);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  transition: opacity 0.15s, transform 0.1s;
}

.site-btn:hover {
  opacity: 0.88;
}

.site-btn:active {
  transform: translateY(1px);
}

.site-btn.is-suspect {
  background: var(--warn-bg);
  border-color: var(--warn-bg);
  color: var(--warn-fg);
}

.legal-badge {
  padding: 0 4px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.25);
  font-size: 9px;
}

.suspect-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.18);
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}

.empty-tip,
.fallback-panel {
  padding: 8px;
  border-radius: 6px;
  background: var(--surface-soft);
  border: 1px dashed var(--border);
  color: var(--muted);
  font-size: 11px;
}

.fallback-title {
  margin: 0 0 6px;
}

.fallback-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.fallback-row .query-input {
  flex: 1;
  min-width: 120px;
  width: auto;
}

.link-btn {
  color: var(--accent);
  text-decoration: underline;
  padding: 0;
}
</style>
