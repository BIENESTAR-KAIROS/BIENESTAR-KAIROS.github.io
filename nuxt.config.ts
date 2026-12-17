import { randomUUID } from 'node:crypto'
import { resolvePath } from 'nuxt/kit'
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'
// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  runtimeConfig: {
    app: {
      newsApiKey: process.env.NUXT_NEWS_API_KEY,
      gravatarApiKey: process.env.GRAVATAR_API_KEY,
      gravatarApi: process.env.GRAVATAR_API,
    },
    public: {
      entryStatisticsEnabled:
        process.env.NUXT_PUBLIC_ENTRY_STATISTICS_ENABLED || 'false',
      apiBase: `${process.env.API_BASE_URL}`,
      apiLocalBase: `${process.env.API_LOCAL_BASE_URL}`,
      apiStatsBase: `${process.env.API_STATS_BASE_URL}`,
      apiLocalStatsBase: `${process.env.API_LOCAL_STATS_BASE_URL}`,
      gowtherBase: process.env.API_GOWTHER_BASE_URL || '',
      gowtherLocalBase:
        process.env.API_LOCAL_GOWTHER_BASE_URL || 'http://127.0.0.1:8082',
      apiVersion: `${process.env.API_VERSION}`,
    },
  },

  app: {
    head: {
      title: 'Bienestar KAIROS',
      htmlAttrs: {
        lang: 'es',
      },
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
      charset: 'utf-16',
      viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
    },
  },

  typescript: {
    shim: false,
  },

  ssr: false,
  compatibilityDate: '2025-03-25',
  devtools: { enabled: true },

  css: [
    'assets/css/main.css',
    'vuetify/lib/styles/main.sass',
    '@mdi/font/css/materialdesignicons.min.css',
  ],

  build: {
    transpile: ['vuetify'],
  },

  modules: [
    '@pinia/nuxt',
    '@vite-pwa/nuxt',
    '@eurym3d0n/nuxt-gravatar',
    '@nuxt/eslint',
    '@nuxtjs/leaflet',
  ],
  pwa: {
    manifest: {
      name: 'Bienestar KAIROS',
      short_name: 'KAIROS',
      lang: 'es',
      theme_color: '#04474A',
      icons: [{ src: '/logo-dark.png', sizes: '2250x2250', type: 'image/png' }],
    },
    // Nitro serves the SPA shell dynamically. Workbox needs a versioned entry
    // for the navigation fallback even when no index.html is emitted.
    additionalManifestEntries: [{ url: '/', revision: randomUUID() }],
    generateSW: {
      globPatterns: ['**/*.{js,css,html}', '_nuxt/*.{png,woff2}'],
    },
    includeAssets: ['logo-dark.png', 'logo-white.png', 'favicon.ico'],
  },
  leaflet: {
    heat: true,
  },
  eslint: {
    config: {
      standalone: true,
    },
  },

  vite: {
    vue: {
      template: {
        transformAssetUrls,
      },
    },
  },

  hooks: {
    'vite:extendConfig': async (config) => {
      config?.plugins?.push(
        vuetify({
          styles: { configFile: await resolvePath('./settings.scss') },
        }),
      )
    },
  },
})
