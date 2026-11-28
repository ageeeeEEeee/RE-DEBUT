import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// Portable JSON from a second device. No IDB seeding or private application calls.
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X5mQAAAAASUVORK5CYII=';
const row = { group: 'Studio E2E', debut: '2020-01-01', title: 'Silk & Silver', date: '2020-02-29',
  kind: '专辑', mode: 'texture', color: '#f2f2f2', ink: '#111111', cover: image, poster: image };
const initial = { version: 1, groupId: 'twice', journey: null, marks: {}, otherJourneys: {}, importedCatalog: [row] };

async function restore(page: Page, payload: Buffer) {
  await page.goto('./#/me');
  page.once('dialog', dialog => dialog.accept());
  await page.getByLabel('导入 JSON').setInputFiles({ name: 'archive.json', mimeType: 'application/json', buffer: payload });
  await expect(page.getByText('已导入备份，旅程与记录已更新。')).toBeVisible();
}

test('custom group persists, joins calendar and remains portable with its artwork and marks', async ({ page, browser, baseURL }) => {
  await restore(page, Buffer.from(JSON.stringify(initial)));
  const pick = page.getByRole('combobox', { name: '切换团体' });
  await pick.click();
  await page.getByRole('option', { name: row.group, exact: true }).click();
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await expect(page.getByRole('link', { name: '导入团体档案' })).toHaveAttribute('href', '#/import');
  await page.getByRole('link', { name: row.title, exact: true }).click();
  await expect(page.getByText('个人导入', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '收藏', exact: true }).click();
  await page.getByRole('button', { name: '从这里开始' }).click();
  const hero = page.locator('.cover--imported');
  await expect(hero.getByRole('heading', { name: '2020.02.29' })).toBeVisible();
  await expect(hero.locator('.cover-panorama img')).toHaveAttribute('src', /^blob:/);
  await page.reload();
  await expect(hero.getByRole('heading', { name: '2020.02.29' })).toBeVisible();
  await expect(pick).toContainText(row.group);
  await page.getByRole('link', { name: '历史日历' }).click();
  await expect(page.getByRole('link', { name: row.title, exact: true })).toBeVisible();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  await expect(page.getByRole('link', { name: row.title, exact: true })).toBeVisible();
  const exported = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 JSON' }).click();
  const path = await (await exported).path();
  const bytes = await readFile(path!);
  const backup = JSON.parse(bytes.toString());
  expect(backup.importedCatalog[0]).toMatchObject(row);
  expect(backup.groupId).toMatch(/^user-/);
  const second = await browser.newContext({ baseURL });
  try {
    const other = await second.newPage();
    await restore(other, bytes);
    await expect(other.getByRole('combobox', { name: '切换团体' })).toContainText(row.group);
    await expect(other.getByRole('link', { name: row.title, exact: true })).toBeVisible();
    await other.getByRole('link', { name: '旅程', exact: true }).click();
    await expect(other.locator('.cover--imported time')).toHaveAttribute('datetime', row.date);
    await expect(other.locator('.cover-panorama img')).toHaveJSProperty('naturalWidth', 1);
  } finally { await second.close(); }
});
