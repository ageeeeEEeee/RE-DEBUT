import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4173', browserName: 'chromium',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
  webServer: { command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI }
});
