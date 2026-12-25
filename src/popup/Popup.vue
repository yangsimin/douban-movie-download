<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { getTotalLaunches, isSiteSuspect, loadSettings, resetAllStats, saveSettings, watchSettings } from '~/core'
import type { Settings, UiMode } from '~/core'

const settings = ref<Settings | null>(null)
let unwatch: (() => void) | undefined

const totalLaunches = computed(() => settings.value ? getTotalLaunches(settings.value) : 0)
const suspectCount = computed(() => settings.value
  ? settings.value.sites.filter(site => site.enabled && isSiteSuspect(settings.value!, site.id)).length
  : 0)
const recentHistory = computed(() => settings.value?.history.slice(0, 5) || [])

async function update(patch: Partial<Settings>) {
  if (!settings.value)
    return
  settings.value = await saveSettings({ ...settings.value, ...patch })
}

function setUiMode(mode: UiMode) {
  update({ uiMode: mode })
}

function openOptionsPage() {
  browser.runtime.openOptionsPage()
}

async function clearHistory() {
  if (!settings.value)
    return
  settings.value = await saveSettings(resetAllStats(settings.value))
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

onMounted(async () => {
  settings.value = await loadSettings()
  unwatch = watchSettings(next => (settings.value = next))
})

onUnmounted(() => unwatch?.())
</script>

<template>
  <main class="popup">
    <header class="popup-head">
      <div class="brand">
        <span class="brand-dot" />
        <div>
          <h1>豆瓣资源入口</h1>
          <p>结构化检索 · 可配置站点 · 本地存储</p>
        </div>
      </div>
    </header>

    <div v-if="settings" class="popup-body">
      <section class="card">
        <label class="switch-row">
          <span>启用条目页入口</span>
          <input
            type="checkbox"
            :checked="settings.enabled"
            @change="update({ enabled: ($event.target as HTMLInputElement).checked })"
          >
        </label>
        <div class="field">
          <span class="field-label">入口形态</span>
          <div class="segment">
            <button type="button" :class="{ active: settings.uiMode === 'inline' }" @click="setUiMode('inline')">
              行内紧凑条
            </button>
            <button type="button" :class="{ active: settings.uiMode === 'floating' }" @click="setUiMode('floating')">
              右下悬浮
            </button>
          </div>
        </div>
      </section>

      <section class="stats">
        <div class="stat">
          <strong>{{ totalLaunches }}</strong>
          <span>累计跳转</span>
        </div>
        <div class="stat">
          <strong>{{ settings.sites.filter(s => s.enabled).length }}</strong>
          <span>启用站点</span>
        </div>
        <div class="stat">
          <strong :class="{ warn: suspectCount > 0 }">{{ suspectCount }}</strong>
          <span>疑似失效</span>
        </div>
      </section>

      <section v-if="recentHistory.length" class="card">
        <div class="section-head">
          <span>最近检索</span>
          <button type="button" class="text-btn" @click="clearHistory">
            清空统计与历史
          </button>
        </div>
        <ul class="history-list">
          <li v-for="item in recentHistory" :key="item.id">
            <span class="history-title" :title="item.query">{{ item.title }}</span>
            <span class="history-meta">{{ item.siteName }} · {{ formatTime(item.timestamp) }}</span>
          </li>
        </ul>
      </section>
      <p v-else class="hint">
        历史记录默认关闭，可在配置中心开启。所有数据仅保存在本地。
      </p>

      <button type="button" class="primary-btn" @click="openOptionsPage">
        打开配置中心
      </button>
      <p class="disclaimer">
        仅做搜索跳转，不提供内容。请遵守法律与目标站点条款。
      </p>
    </div>
  </main>
</template>

<style scoped>
.popup {
  --fg: #1f2937;
  --muted: #6b7280;
  --border: #e5e7eb;
  --surface: #ffffff;
  --surface-soft: #f8fafc;
  --accent: #0f766e;
  --accent-soft: #e6f4f1;
  --warn: #b45309;

  width: 320px;
  box-sizing: border-box;
  padding: 14px;
  background: var(--surface);
  color: var(--fg);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
  font-size: 12px;
}

.popup-head {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 4px var(--accent-soft);
}

h1 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.popup-head p {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 11px;
}

.popup-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 12px;
}

.card {
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-soft);
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  cursor: pointer;
}

.switch-row input {
  accent-color: var(--accent);
  width: 16px;
  height: 16px;
}

.field {
  margin-top: 10px;
}

.field-label {
  display: block;
  color: var(--muted);
  font-size: 11px;
  margin-bottom: 5px;
}

.segment {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.segment button {
  padding: 5px 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.segment button.active {
  background: var(--accent);
  color: #fff;
  font-weight: 600;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 4px;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.stat strong {
  font-size: 17px;
  line-height: 1.2;
}

.stat strong.warn {
  color: var(--warn);
}

.stat span {
  color: var(--muted);
  font-size: 10px;
  margin-top: 2px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  margin-bottom: 6px;
}

.text-btn {
  border: 0;
  background: transparent;
  color: var(--accent);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  padding: 0;
}

.history-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.history-list li {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-bottom: 5px;
  border-bottom: 1px dashed var(--border);
}

.history-list li:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.history-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.history-meta {
  color: var(--muted);
  font-size: 10px;
}

.hint {
  margin: 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}

.primary-btn {
  width: 100%;
  padding: 8px;
  border: 0;
  border-radius: 7px;
  background: var(--accent);
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.primary-btn:hover {
  opacity: 0.9;
}

.disclaimer {
  margin: 0;
  color: var(--muted);
  font-size: 10px;
  text-align: center;
}
</style>
