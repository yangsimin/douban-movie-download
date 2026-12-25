import fs from 'fs-extra'
import type { Manifest } from 'webextension-polyfill'
import type PkgType from '../package.json'
import { isDev, isFirefox, port, r } from '../scripts/utils'

const DOUBAN_HOSTS = [
  'https://movie.douban.com/*',
  'https://book.douban.com/*',
  'https://music.douban.com/*',
  'https://game.douban.com/*',
]

export async function getManifest() {
  const pkg = (await fs.readJSON(r('package.json'))) as typeof PkgType

  // update this file to update this manifest.json
  // can also be conditional based on your need
  const manifest: Manifest.WebExtensionManifest = {
    manifest_version: 3,
    name: pkg.displayName || pkg.name,
    version: pkg.version,
    description: pkg.description,
    action: {
      default_icon: './assets/icon-512.png',
      default_popup: './dist/popup/index.html',
    },
    options_ui: {
      page: './dist/options/index.html',
      open_in_tab: true,
    },
    background: isFirefox
      ? {
          scripts: ['dist/background/index.mjs'],
          type: 'module',
        }
      : {
          service_worker: './dist/background/index.mjs',
        },
    icons: {
      16: './assets/icon-512.png',
      48: './assets/icon-512.png',
      128: './assets/icon-512.png',
    },
    permissions: ['storage', 'activeTab'],
    host_permissions: DOUBAN_HOSTS,
    content_scripts: [
      {
        matches: [
          '*://movie.douban.com/subject/*/',
          '*://movie.douban.com/subject/*/?*',
          '*://book.douban.com/subject/*/',
          '*://book.douban.com/subject/*/?*',
          '*://music.douban.com/subject/*/',
          '*://music.douban.com/subject/*/?*',
          '*://game.douban.com/subject/*/',
          '*://game.douban.com/subject/*/?*',
        ],
        js: ['dist/contentScripts/index.global.js'],
      },
    ],
    web_accessible_resources: [
      {
        resources: ['dist/contentScripts/style.css'],
        matches: DOUBAN_HOSTS,
      },
    ],
    content_security_policy: {
      extension_pages: isDev
        // eslint-disable-next-line operator-linebreak
        ? // this is required on dev for Vite script to load
          `script-src \'self\' http://localhost:${port}; object-src \'self\'`
        : 'script-src \'self\'; object-src \'self\'',
    },
  }

  // FIXME: not work in MV3
  if (isDev && false) {
    // for content script, as browsers will cache them for each reload,
    // we use a background script to always inject the latest version
    // see src/background/contentScriptHMR.ts
    delete manifest.content_scripts
    manifest.permissions?.push('webNavigation')
  }

  return manifest
}
