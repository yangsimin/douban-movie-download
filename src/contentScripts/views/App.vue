<script setup lang="ts">
import 'uno.css'
import { moviePlugins } from '../plugins.movie'
import { bookPlugins } from '../plugins.book'

export interface Plugin {
  name: string
  type: 'download' | 'online'
  onClick: (movieName: string) => void
}

type PageType = 'movie' | 'book'

const pageType: PageType = location.host === 'movie.douban.com' ? 'movie' : 'book'

const subject = getSubject(pageType)
const plugins: Plugin[] = getPlugins(pageType)

const downloadPlugins = plugins.filter(p => p.type === 'download')
const onlinePlugins = plugins.filter(p => p.type === 'online')

const containerStyle = {
  fontSize: '11px',
  margin: '5px 0',
}
const titleStyle = {
  display: 'inline-block',
  fontSize: '14px',
  width: '5em',
}
const buttonContainerStyle = {
  display: 'inline-flex',
  justifyContent: 'flex-start',
  alignItems: 'center',
  gap: '4px',
}
const buttonStyle = {
  padding: '5px 10px',
  border: '1px solid #fff',
  borderRadius: '3px',
  backgroundColor: '#007722',
  color: '#fff',
  cursor: 'pointer',
}

function getSubject(pageType: PageType) {
  if (pageType === 'movie') {
    const title = document.querySelector('.related-info > h2')
    return title?.firstElementChild?.textContent?.replace('的剧情简介', '')
  }
  else {
    const title = document.querySelector('h1 > :first-child')
    return title?.textContent
  }
}

function getPlugins(pageType: PageType) {
  return pageType === 'movie' ? moviePlugins : bookPlugins
}
</script>

<template>
  <Teleport v-if="subject" to="h1">
    <div v-if="downloadPlugins.length" :style="containerStyle">
      <span :style="titleStyle">马上下载:</span>
      <div :style="buttonContainerStyle">
        <button
          v-for="plugin in downloadPlugins"
          :key="plugin.name"
          :style="buttonStyle"
          @click="plugin.onClick(subject)"
        >
          {{ plugin.name }}
        </button>
      </div>
    </div>
    <div v-if="onlinePlugins.length" :style="containerStyle">
      <span :style="titleStyle">在线观看:</span>
      <div :style="buttonContainerStyle">
        <button
          v-for="plugin in onlinePlugins"
          :key="plugin.name"
          :style="buttonStyle"
          @click="plugin.onClick(subject)"
        >
          {{ plugin.name }}
        </button>
      </div>
    </div>
  </Teleport>
</template>
