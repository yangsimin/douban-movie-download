import type { Plugin } from './views/App.vue'
import { openUrlByForm } from '~/composables/utils'

export const moviePlugins: Plugin[] = [
  {
    name: 'BT天堂',
    type: 'download',
    onClick: (movieName: string) => {
      openUrlByForm('https://www.bt-tt.com/e/search/', 'post', {
        show: 'title,newstext',
        keyboard: movieName,
        searchType: '影视搜索',
      })
    },
  },
  {
    name: '迅雷电影天堂',
    type: 'download',
    onClick: (movieName: string) => {
      openUrlByForm('https://www.xl720.com/', 'get', {
        s: movieName,
      })
    },
  },
  {
    name: 'BT世界网',
    type: 'download',
    onClick: (movieName: string) => {
      openUrlByForm('https://www.btsj6.com', 'get', {
        s: movieName,
      })
    },
  },
  {
    name: '音范丝4K',
    type: 'download',
    onClick: (movieName: string) => {
      openUrlByForm('https://www.yinfans.me', 'get', {
        s: movieName,
      })
    },
  },
  {
    name: '磁力引擎',
    type: 'download',
    onClick: (movieName: string) => {
      openUrlByForm('http://eclyq.one', 'post', {
        q: movieName,
      })
    },
  },
  {
    name: 'LIBVIO',
    type: 'online',
    onClick: (movieName: string) => {
      openUrlByForm('https://www.libvio.vip/search/-------------.html', 'get', {
        wd: movieName,
      })
    },
  },
  {
    name: 'movie-web',
    type: 'online',
    onClick: (movieName: string) => {
      window.open(`https://movie-web.app/browse/${movieName}`, '_blank')
    },
  },
]
