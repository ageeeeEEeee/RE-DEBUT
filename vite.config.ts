import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icon.svg', 're-debut-widget.js'],
    workbox: {
      maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
      globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico,webp,woff2,txt}'],
      directoryIndex: null,
      navigateFallback: null,
      runtimeCaching: [{
        urlPattern: /\/assets\/(?:mobilenet-cover|ort-wasm-simd-threaded)-[\w-]+\.(?:onnx|wasm|mjs)$/,
        handler: 'CacheFirst',
        options: { cacheName: 'cover-vision-model', expiration: { maxEntries: 4 } }
      }, {
        urlPattern: ({ request }) => request.mode === 'navigate',
        handler: 'NetworkOnly',
        options: {
          fetchOptions: { cache: 'reload' },
          precacheFallback: { fallbackURL: 'index.html' }
        }
      }]
    },
    manifest: {
      name: 'RE:DEBUT 偶像历史时间机', short_name: 'RE:DEBUT', lang: 'zh-CN',
      start_url: './', scope: './', display: 'standalone',
      background_color: '#f8f7fc', theme_color: '#f8f7fc',
      icons: [
        { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
      ]
    }
  })]
});
