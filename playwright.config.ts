import { defineConfig } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT ?? 45184);
const baseURL = 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL, browserName: 'chromium',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
  webServer: { command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --strictPort --port ' + port,
    url: baseURL, reuseExistingServer: !process.env.CI }
});
