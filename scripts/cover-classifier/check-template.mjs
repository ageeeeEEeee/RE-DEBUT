import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const [url, archive] = process.argv.slice(2);
if (!url || !archive) throw Error('Usage: node check-template.mjs SITE_URL|--dev EXAMPLE_ZIP');
let vite;
let base = url;
if (url === '--dev') {
  const { createServer } = await import('vite');
  vite = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)),
    server: { host: '127.0.0.1', port: 45306, strictPort: true }, logLevel: 'warn' });
  await vite.listen();
  base = 'http://127.0.0.1:45306/';
}
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.goto(new URL('#/import', base).href);
  await page.getByLabel('导入 ZIP').setInputFiles(resolve(archive));
  await page.getByRole('button', { name: '读取文件' }).click();
  for (const title of ['First Light', 'Parallel', 'Ink Study', 'Blue Hour']) {
    await page.getByRole('heading', { name: title }).waitFor();
    const actual = await page.locator('.import-record-head').innerText();
    console.log(actual);
    if (title === 'Parallel') assert.match(actual, /纹理延展/);
    await page.getByRole('button', { name: '确认此条' }).click();
  }
} finally {
  await browser.close();
  await vite?.close();
}
