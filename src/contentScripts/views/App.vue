<script setup lang="ts">
import 'uno.css'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { getHost, hideOnPage, isHiddenOnPage, placeHost } from '../host'
import { hostStyleVars, sampleHostStyle } from '../hostStyle'
import { watchRouteChanges } from '../route'
import {
  OPEN_OPTIONS_MESSAGE,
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
import type { QueryOption, Settings, SiteDefinition, SubjectInfo } from '~/core'

const props = defineProps<{
  initialSettings: Settings
  initialSubject: SubjectInfo | null
}>()

const settings = ref<Settings>(props.initialSettings)
const subject = ref<SubjectInfo | null>(props.initialSubject)
const expanded = ref(props.initialSettings.uiMode === 'inline' && !props.initialSettings.defaultCollapsed)
const showTools = ref(false)
const manualMode = ref(false)
const manualTitle = ref('')
const customQuery = ref('')
const strategy = ref(props.initialSettings.queryStrategy)
const feedback = ref<{ type: 'error' | 'info'; text: string } | null>(null)
const hostStyle = ref(hostStyleVars(sampleHostStyle()))
let feedbackTimer: number | undefined
let unwatchSettings: (() => void) | undefined
let unwatchRoute: (() => void) | undefined

const currentSubject = computed<SubjectInfo | null>(() => {
  if (manualMode.value) {
    const title = sanitizeQuery(manualTitle.value)
    if (!title)
      return null
    return { pageType: detectPageType(location.href) || 'movie', title, aliases: [] }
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
  {
    key: 'online',
    label: currentSubject.value?.pageType === 'book' ? '在线阅读' : '在线观看',
    sites: sites.value.filter(site => site.category === 'online'),
  },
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

function resample() {
  hostStyle.value = hostStyleVars(sampleHostStyle())
}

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
  resample()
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
    customQuery.value = ''
    settings.value = { ...settings.value, queryStrategy: option.strategy }
    persist(settings.value)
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

async function handleOpenOptions() {
  try {
    const response = await browser.runtime.sendMessage({ type: OPEN_OPTIONS_MESSAGE }) as { ok?: boolean } | undefined
    if (!response?.ok)
      notify('无法打开配置中心，请从扩展图标进入', 'error')
  }
  catch {
    notify('无法打开配置中心，请从扩展图标进入', 'error')
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && showTools.value)
    showTools.value = false
}

function handleRouteChange(url: string) {
  subject.value = extractSubject(document, url)
  manualMode.value = false
  manualTitle.value = ''
  customQuery.value = ''
  showTools.value = false
  expanded.value = settings.value.uiMode === 'inline' && !settings.value.defaultCollapsed
  resample()
  const host = getHost()
  if (host) {
    if (isHiddenOnPage())
      host.remove()
    else
      placeHost(host, settings.value.uiMode)
  }
}

watch(strategy, (value) => {
  customQuery.value = ''
  settings.value = { ...settings.value, queryStrategy: value }
  persist(settings.value)
})

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
  unwatchSettings = watchSettings((next) => {
    settings.value = next
    expanded.value = next.uiMode === 'inline' ? !next.defaultCollapsed : expanded.value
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
  <div
    class="entry-root"
    :class="{ 'is-floating': settings.uiMode === 'floating', 'is-inline': settings.uiMode === 'inline' }"
    :style="hostStyle"
    @mouseenter="resample"
    @focusin="resample"
  >
    <button v-if="!expanded" class="trigger-link" type="button" @click="expanded = true">
      找资源
    </button>

    <template v-else>
      <div v-for="group in groups" :key="group.key" class="entry-row">
        <span class="row-label">{{ group.label }}:</span>
        <button
          v-for="site in group.sites"
          :key="site.id"
          class="site-btn"
          :class="{ 'is-suspect': suspect(site) }"
          type="button"
          :title="suspect(site) ? '连续失败，可能已失效；可在更多选项中重置' : site.note || `在新标签检索 ${site.name}`"
          @click="handleSiteClick(site)"
        >
          {{ site.name }}
        </button>
      </div>

      <div v-if="!currentSubject" class="fallback-inline">
        <span class="fallback-text">未识别到标题</span>
        <button class="text-link" type="button" @click="handleRetry">
          重试
        </button>
        <input
          v-model="manualTitle"
          class="bare-input"
          type="text"
          maxlength="200"
          placeholder="或手动输入标题"
          @keydown.enter="handleManual"
        >
        <button class="text-link" type="button" @click="handleManual">
          使用
        </button>
      </div>

      <div class="tools-line">
        <button
          class="more-btn"
          type="button"
          :aria-expanded="showTools"
          aria-label="更多检索选项"
          title="搜索词、配置与隐藏"
          @click="showTools = !showTools"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <circle cx="2.2" cy="6" r="1" />
            <circle cx="6" cy="6" r="1" />
            <circle cx="9.8" cy="6" r="1" />
          </svg>
        </button>
      </div>

      <div v-if="showTools" class="tools-panel">
        <template v-if="currentSubject">
          <div class="tool-row">
            <span class="tool-label">搜索词</span>
            <code class="query-value" :title="query">{{ query }}</code>
            <button class="text-link" type="button" @click="handleCopy">
              复制
            </button>
            <button v-if="lastReuse" class="text-link" type="button" @click="handleReuse">
              复用上次：{{ lastReuse.site.name }}
            </button>
          </div>
          <div class="tool-row">
            <span class="tool-label">策略</span>
            <button
              v-for="option in queryOptions"
              :key="option.key"
              class="text-link"
              :class="{ 'is-active': option.strategy ? (!customQuery && strategy === option.strategy) : customQuery === option.query }"
              type="button"
              @click="handleOptionClick(option)"
            >
              {{ option.label }}
            </button>
            <input
              v-model="customQuery"
              class="bare-input query-edit"
              type="text"
              maxlength="200"
              placeholder="自定义搜索词"
            >
          </div>
          <div v-if="subject" class="meta-line">
            <span v-if="subject.year">年份 {{ subject.year }}</span>
            <span v-if="subject.originalTitle">原名 {{ subject.originalTitle }}</span>
            <span v-if="subject.author">作者/导演 {{ subject.author }}</span>
            <span v-if="subject.isbn">ISBN {{ subject.isbn }}</span>
          </div>
          <div v-if="groups.some(group => group.sites.some(suspect))" class="tool-row">
            <span class="tool-label">失效重置</span>
            <button
              v-for="site in sites.filter(suspect)"
              :key="site.id"
              class="text-link"
              type="button"
              @click="handleResetSite(site)"
            >
              {{ site.name }}
            </button>
          </div>
        </template>
        <div class="tool-row">
          <button class="text-link" type="button" @click="handleOpenOptions">
            配置站点
          </button>
          <button class="text-link" type="button" @click="hideOnPage">
            本页隐藏
          </button>
          <span v-if="sites.some(site => site.legal)" class="legal-note">含合法入口预设</span>
        </div>
      </div>

      <div v-if="feedback" class="feedback-inline" :class="feedback.type" role="status">
        {{ feedback.text }}
      </div>
    </template>
  </div>
</template>

<style>
:host {
  all: initial;
  display: block;
  font-family: var(--host-font);
  font-size: var(--host-size);
  line-height: 1.5;
  color: var(--host-text);
}

.entry-host-inline {
  position: relative;
  z-index: 1;
  margin: 2px 0 6px;
}

.entry-host-floating {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 2147483000;
}

/* 行内形态：沿用豆瓣标题下方两行排布与品牌绿，无卡片、无边框、无阴影 */
.entry-root {
  font-family: var(--host-font);
  font-size: var(--host-size);
  line-height: 1.5;
  color: var(--host-text);
}

.entry-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin: 2px 0;
}

.row-label {
  display: inline-block;
  min-width: 5em;
  font-size: var(--host-size);
  font-weight: 600;
  color: var(--host-text);
}

.site-btn {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid var(--host-green);
  border-radius: 2px;
  background: var(--host-green);
  color: #fff;
  font-family: inherit;
  font-size: 11px;
  line-height: 17px;
  cursor: pointer;
  transition: opacity 0.12s ease-out;
}

.site-btn:hover {
  opacity: 0.85;
}

.site-btn:active {
  transform: translateY(0.5px);
}

.site-btn:focus-visible,
.text-link:focus-visible,
.more-btn:focus-visible,
.trigger-link:focus-visible,
.bare-input:focus-visible {
  outline: 2px solid var(--host-link);
  outline-offset: 1px;
}

.site-btn.is-suspect {
  background: transparent;
  color: var(--host-green);
  opacity: 0.55;
}

.site-btn.is-suspect:hover {
  opacity: 0.85;
}

.trigger-link,
.text-link,
.more-btn {
  border: 0;
  background: transparent;
  color: var(--host-link);
  font-family: inherit;
  font-size: 11px;
  padding: 0 2px;
  cursor: pointer;
  text-decoration: none;
}

.trigger-link {
  opacity: 0.4;
  transition: opacity 0.12s ease-out;
}

.trigger-link:hover,
.trigger-link:focus-visible {
  opacity: 1;
  text-decoration: underline;
}

.text-link:hover {
  text-decoration: underline;
}

.text-link.is-active {
  color: var(--host-text);
  font-weight: 600;
}

.tools-line {
  margin-top: 1px;
}

.more-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.35;
  transition: opacity 0.12s ease-out;
}

.more-btn:hover,
.more-btn:focus-visible,
.more-btn[aria-expanded="true"] {
  opacity: 1;
}

.tools-panel {
  max-width: 680px;
  margin: 4px 0 2px;
  padding: 5px 0 0;
  border-top: 1px dashed var(--host-border);
  font-size: 11px;
  color: var(--host-muted);
}

.tool-row,
.fallback-inline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 8px;
  margin: 2px 0;
}

.tool-label,
.fallback-text {
  color: var(--host-muted);
}

.query-value {
  color: var(--host-text);
  font-family: inherit;
  font-size: 11px;
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bare-input {
  border: 0;
  border-bottom: 1px solid var(--host-border);
  background: transparent;
  color: var(--host-text);
  font-family: inherit;
  font-size: 11px;
  padding: 1px 2px;
  min-width: 110px;
}

.bare-input:focus {
  outline: none;
  border-bottom-color: var(--host-link);
}

.query-edit {
  flex: 1;
  min-width: 120px;
  max-width: 240px;
}

.meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  margin: 3px 0;
  color: var(--host-muted);
}

.legal-note {
  color: var(--host-muted);
}

.feedback-inline {
  margin: 2px 0;
  font-size: 11px;
  color: var(--host-muted);
}

.feedback-inline.error {
  color: #b91c1c;
}

/* 悬浮形态同样保持无卡片化：低透明度文字触发，展开后用宿主底色与细线 */
.entry-root.is-floating {
  background: var(--host-surface);
  padding: 3px 6px;
  border: 1px solid var(--host-border);
  border-radius: 2px;
  max-width: 320px;
}

.entry-root.is-floating .trigger-link {
  opacity: 0.35;
}

.entry-root.is-floating .row-label {
  display: block;
  min-width: 0;
}

@media (prefers-reduced-motion: reduce) {
  .site-btn,
  .trigger-link,
  .more-btn {
    transition: none;
  }
}
</style>
