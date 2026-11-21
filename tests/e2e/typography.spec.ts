import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

async function readDownload(page: Page, buttonName: string, filename: string) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: buttonName }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe(filename);
  const file = await download.path();
  if (!file) throw new Error('Download did not finish: ' + filename);
  return readFile(file, 'utf8');
}

test('comparison is a draft until applied and survives navigation and reload', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route(url => url.hostname === 'twice.jype.com', route => route.abort());
  await page.goto('./#/me');
  await page.getByRole('link', { name: '字体与排版' }).click();
  await expect(page).toHaveURL(/#\/typography$/);
  const root = page.locator('html');
  const apply = page.getByRole('button', { name: '应用到网页' });
  const radios = page.getByRole('radio');
  await expect(radios).toHaveCount(4);
  for (const name of ['圆润手记', '清透黑体', '杂志宋体', '紧凑索引']) {
    await expect(page.getByRole('radio', { name, exact: true })).toHaveCount(1);
  }
  const initial = await root.getAttribute('data-type-theme');
  const id = initial === 'round' ? 'serif' : 'round';
  const radio = page.getByRole('radio', { name: id === 'round' ? '圆润手记' : '杂志宋体' });
  await radio.press('Space');
  await expect(radio).toBeChecked();
  await expect(root).toHaveAttribute('data-type-theme', initial!);
  await expect(page.getByRole('group', { name: '导出当前方案' })).toHaveCount(0);
  await apply.click();
  await page.reload();
  await expect(radio).toBeChecked();
  await expect(apply).toBeDisabled();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  await expect(root).toHaveAttribute('data-type-theme', id);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family',
    id === 'round' ? /REDEBUT Rounded/ : /Songti SC/);

  await page.goto('./#/record/ready-to-be-live');
  const title = page.getByRole('heading', { name: 'READY TO BE in JAPAN SPECIAL', exact: true });
  await expect(title).toHaveCSS('font-family', /Courgette/);
  expect(await title.evaluate(async element => {
    await document.fonts.ready;
    const text = document.createRange();
    text.selectNodeContents(element);
    return new Set(Array.from(text.getClientRects(), rect => rect.top)).size;
  })).toBeGreaterThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('downloads the selected design and a standalone theme with local font data', async ({ page, context }) => {
  await page.route(url => url.hostname === 'twice.jype.com', route => route.abort());
  await page.goto('./#/typography');
  const round = page.getByRole('radio', { name: '圆润手记' });
  if (!(await round.isChecked())) {
    await round.press('Space');
    await page.getByRole('button', { name: '应用到网页' }).click();
  }
  const notes = await readDownload(page, '导出设计规范', 'design.md');
  const css = await readDownload(page, '导出 theme.css', 'theme.css');
  expect(notes).toContain('圆润手记');
  expect(notes).toContain('Courgette');
  expect(css).toContain('SIL OPEN FONT LICENSE');
  const sample = await context.newPage();
  const requests: string[] = [];
  await sample.route(/^https?:/, route => { requests.push(route.request().url()); return route.abort(); });
  await sample.setContent('<html lang="zh-CN"><body><h1>回到出道那天</h1><p class="record-title" lang="en">THE STORY BEGINS</p></body></html>');
  await sample.addStyleTag({ content: css });
  await expect(sample.locator('h1')).toHaveCSS('font-family', /REDEBUT Rounded/);
  await expect(sample.locator('.record-title')).toHaveCSS('font-family', /Courgette/);
  const loaded = await sample.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts).filter(face => face.status === 'loaded').map(face => face.family);
  });
  expect(loaded).toEqual(expect.arrayContaining(['REDEBUT Rounded', 'Courgette']));
  expect(css.match(/url\([^)]*\)/g)?.every(url => url.includes('data:font/woff2;base64,'))).toBe(true);
  expect(requests).toEqual([]);
});
