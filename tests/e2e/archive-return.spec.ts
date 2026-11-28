import { expect, test, type Page } from '@playwright/test';

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('returning from a record restores the mobile archive, including its scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  await page.goto('./#/archive');
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await choose(page, '进度', '未看');
  await choose(page, '排序', '从晚到早');
  const record = page.locator('.record-title').nth(15);
  await record.scrollIntoViewIfNeeded();
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(scrollY).toBeGreaterThan(500);
  await record.click();
  const detail = page.url();
  await page.getByRole('link', { name: '返回档案馆' }).click();
  await expect(page).toHaveURL(/#\/archive$/);
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - scrollY)).toBeLessThan(8);
  await expect(page.getByRole('combobox', { name: '进度' })).toHaveText(/未看/);
  await expect(page.getByRole('combobox', { name: '排序' })).toHaveText(/从晚到早/);
  await expect(page.getByRole('button', { name: '筛选 · 1' })).toHaveAttribute('aria-expanded', 'true');

  // An in-page return should leave the record on the browser's Forward stack.
  await page.goForward();
  await expect(page).toHaveURL(detail);
  await page.goBack();
  await expect(page).toHaveURL(/#\/archive$/);
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - scrollY)).toBeLessThan(8);
});

test('archive searches survive a detail round trip and remain specific to the selected group', async ({ page }) => {
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  await page.goto('./#/archive');
  const search = page.getByRole('searchbox', { name: '搜索档案' });
  await search.fill('The Feels');
  await page.getByRole('link', { name: 'The Feels', exact: true }).click();
  await page.reload();
  await page.goBack();
  await expect(search).toHaveValue('The Feels');
  await expect(page.locator('.record-title')).toHaveCount(1);
  await choose(page, '切换团体', 'aespa');
  await expect(search).toHaveValue('');
  await search.fill('Black Mamba');
  await choose(page, '切换团体', 'TWICE');
  await expect(search).toHaveValue('The Feels');
  await page.getByRole('button', { name: '清除搜索和筛选' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByRole('heading', { name: /全部记录/ })).toBeVisible();
});
