import { test, expect } from '@playwright/test';

test('watched records reopen from My Library and return to the same list', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/archive');
  await page.getByRole('searchbox').fill('The Feels');
  await page.getByRole('link', { name: 'The Feels', exact: true }).click();
  await page.getByRole('button', { name: '标记已看' }).click();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  const lists = page.getByRole('group', { name: '切换记录列表' });
  await expect(lists.getByRole('button', { name: /0 收藏/ })).toHaveAttribute('aria-pressed', 'true');
  await lists.getByRole('button', { name: /1 已看/ }).click();
  const record = page.getByRole('link', { name: 'The Feels', exact: true });
  await record.click();
  await page.getByRole('link', { name: '返回我的' }).click();
  await expect(record).toBeVisible();
  await expect(page).toHaveURL(/#\/me\?list=watched$/);
  await page.reload();
  await expect(lists.getByRole('button', { name: /1 已看/ })).toHaveAttribute('aria-pressed', 'true');
});

test('settings feedback appears beside the changed field and unchanged settings keep the timeline', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: '开启旅程' }).click();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: '保存设置' }) });
  const persistedJourney = () => page.evaluate(() => JSON.parse(localStorage.getItem('re-debut:v1')!).journey);
  const first = await persistedJourney();
  await form.getByRole('button', { name: '保存设置' }).click();
  await expect(form.getByRole('status')).toHaveText('当前设置已生效。');
  expect(await persistedJourney()).toEqual(first);
  await form.getByLabel('时区').fill('not-a-timezone');
  await form.getByRole('button', { name: '保存设置' }).click();
  await expect(form.getByRole('status')).toContainText('请输入有效时区');
  await form.getByLabel('时区').fill('Asia/Tokyo');
  await form.getByRole('button', { name: '保存设置' }).click();
  await expect(form.getByRole('status')).toHaveText('旅程设置已保存。');
  expect((await persistedJourney()).segments.at(-1).clock.timezone).toBe('Asia/Tokyo');
});
