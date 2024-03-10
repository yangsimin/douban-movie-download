import type { Plugin } from './views/App.vue'
import { openUrlByForm } from '~/composables/utils'

export const bookPlugins: Plugin[] = [
  {
    name: '安娜的档案',
    type: 'download',
    onClick: (subject: string) => {
      openUrlByForm('https://zh.annas-archive.gs/search', 'get', {
        q: subject,
      })
    },
  },
]
