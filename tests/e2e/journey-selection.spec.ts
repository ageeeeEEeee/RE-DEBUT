import { test, expect } from '@playwright/test';

test('onboarding, browsing and resuming all use the same selected group', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('./');
  const picker = page.getByRole('combobox', { name: '切换团体' });
  const groupCards = page.getByRole('group', { name: '选择团体' });
  await groupCards.getByRole('button', { name: /SEVENTEEN/ }).click();
  await expect(picker).toContainText('SEVENTEEN');
  await page.getByRole('link', { name: '先看档案' }).click();
  await expect(page.getByRole('link', { name: '17 CARAT', exact: true })).toBeVisible();
  await page.getByRole('link', { name: '旅程', exact: true }).click();
  await expect(groupCards.getByRole('button', { name: /SEVENTEEN/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '开启旅程' }).click();
  await expect(page.getByRole('heading', { name: '2015.05.26' })).toBeVisible();
  await page.getByRole('button', { name: '3×' }).click();
  await page.getByRole('button', { name: '暂停' }).click();
  const journey = await page.evaluate(() => JSON.parse(localStorage.getItem('re-debut:v1')!).journey);
  await picker.click();
  await page.getByRole('option', { name: 'aespa', exact: true }).click();
  await expect(groupCards.getByRole('button', { name: /aespa/ })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(picker).toContainText('aespa');
  await groupCards.getByRole('button', { name: /SEVENTEEN.*继续已有旅程/ }).click();
  await expect(picker).toContainText('SEVENTEEN');
  await expect(page.getByRole('button', { name: '恢复' })).toBeVisible();
  await expect(page.getByRole('button', { name: '3×' })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('re-debut:v1')!).journey)).toEqual(journey);
});
