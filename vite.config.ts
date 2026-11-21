import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icon.svg', 're-debut-widget.js'],
    manifest: {
      name: 'RE:DEBUT 偶像历史时间机', short_name: 'RE:DEBUT', lang: 'zh-CN',
      start_url: './', scope: './', display: 'standalone',
      background_color: '#080b14', theme_color: '#080b14',
      icons: [
        { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
      ]
    }
  })]
});
