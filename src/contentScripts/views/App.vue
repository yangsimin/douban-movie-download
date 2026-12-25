<script setup lang="ts">
import 'uno.css'
import { onMounted, ref } from 'vue'
import { buildQuery, extractSubject, getSitesForPage, loadSettings, openSite, recordLaunch, saveSettings, watchSettings } from '~/core'
import type { Settings, SiteDefinition, SubjectInfo } from '~/core'

const settings = ref<Settings | null>(null)
const subject = ref<SubjectInfo | null>(extractSubject(document, location.href))
const downloadSites = ref<SiteDefinition[]>([])
const onlineSites = ref<SiteDefinition[]>([])

function refresh(state: Settings) {
  settings.value = state
  const sites = subject.value ? getSitesForPage(state.sites, subject.value.pageType) : []
  downloadSites.value = sites.filter(site => site.category === 'download')
  onlineSites.value = sites.filter(site => site.category === 'online')
}

onMounted(async () => {
  refresh(await loadSettings())
  watchSettings(refresh)
})

async function handleClick(site: SiteDefinition) {
  if (!subject.value || !settings.value)
    return
  const query = buildQuery(subject.value, settings.value.queryStrategy)
  const result = openSite(site, query)
  if (result.ok)
    refresh(await saveSettings(recordLaunch(settings.value, { site, subject: subject.value, query, ok: true })))
}
</script>

<template>
  <Teleport v-if="subject && settings?.enabled" to="h1">
    <div style="font-size: 11px; margin: 5px 0;">
      <span style="display: inline-block; font-size: 14px; width: 5em;">马上下载:</span>
      <button
        v-for="site in downloadSites"
        :key="site.id"
        style="padding: 5px 10px; margin-right: 4px; border: 1px solid #fff; border-radius: 3px; background: #007722; color: #fff; cursor: pointer;"
        @click="handleClick(site)"
      >
        {{ site.name }}
      </button>
    </div>
    <div v-if="onlineSites.length" style="font-size: 11px; margin: 5px 0;">
      <span style="display: inline-block; font-size: 14px; width: 5em;">在线观看:</span>
      <button
        v-for="site in onlineSites"
        :key="site.id"
        style="padding: 5px 10px; margin-right: 4px; border: 1px solid #fff; border-radius: 3px; background: #007722; color: #fff; cursor: pointer;"
        @click="handleClick(site)"
      >
        {{ site.name }}
      </button>
    </div>
  </Teleport>
</template>
