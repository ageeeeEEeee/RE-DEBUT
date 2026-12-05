import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { templateZip } from '../../src/app/ImportZip';

test('template → reviewed modes and sample → dated PNG → saved personal archive', async ({ page }) => {
  await page.goto('./#/import');
  await page.getByLabel('导入 ZIP').setInputFiles({ name: 'invalid.zip', mimeType: 'application/zip', buffer: Buffer.from('no zip') });
  await page.getByRole('button', { name: '读取文件' }).click();
  await expect(page.getByRole('alert')).toContainText('ZIP');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载示例 ZIP' }).click();
  const sample = await downloaded;
  await page.getByLabel('导入 ZIP').setInputFiles({ name: sample.suggestedFilename(), mimeType: 'application/zip',
    buffer: await readFile((await sample.path())!) });
  await page.getByRole('button', { name: '读取文件' }).click();
  await expect(page.getByRole('heading', { name: 'First Light' })).toBeVisible();
  await expect(page.locator('.import-material strong')).toHaveText('纯色背景');
  await expect(page.locator('.import-record-head')).toContainText('系统建议 · 纯色填充');
  await expect(page.getByRole('group', { name: '海报方案' }).getByRole('button')).toHaveCount(4);
  await expect(page.getByRole('button', { name: '保存到我的档案' })).toBeDisabled();
  await page.getByRole('button', { name: '纯色填充', exact: true }).click();
  await page.getByLabel('海报背景色').fill('#ffaabb');
  const preview = page.locator('.import-poster canvas');
  await expect(preview).toHaveAttribute('aria-label', /2025-06-01/);
  await page.getByRole('button', { name: '确认此条' }).click();
  await expect(page.locator('.import-material strong')).toHaveText('有规律的重复花纹');
  if (await page.locator('.import-review').isVisible()) {
    await expect(page.getByRole('button', {name:'保留原构图',exact:true})).toHaveAttribute('aria-pressed','true');
  }
  await page.getByRole('button', { name: '纹理延展', exact: true }).click();
  await expect(page.getByText('已手动选择 · 纹理延展')).toBeVisible();
  await expect(page.locator('.import-reason')).toHaveCount(0);
  const original = page.locator('.import-sample-frame canvas');
  await expect(original).toHaveAttribute('aria-label', /Parallel/);
  const rect = (await original.boundingBox())!;
  await page.mouse.move(rect.x + 2, rect.y + 2); await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * .35, rect.y + rect.height * .30); await page.mouse.up();
  await expect(page.locator('.import-sample-selection')).toBeVisible();
  const posterFile = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载日期海报' }).click();
  const poster = await posterFile;
  expect(poster.suggestedFilename()).toBe('Parallel-2025-07-12.png');
  const bytes = await readFile((await poster.path())!);
  expect(bytes.readUInt32BE(16)).toBe(1200); expect(bytes.readUInt32BE(20)).toBe(556);
  await page.getByRole('button', { name: '确认此条' }).click();
  await expect(preview).toHaveAttribute('aria-label', /Ink Study/);
  await page.getByRole('button', { name: '柔和延展', exact: true }).click();
  await expect(page.getByText('已手动选择 · 柔和延展')).toBeVisible();
  await expect(page.locator('.import-sample-selection')).toBeVisible();
  await page.getByRole('button', { name: '确认此条' }).click();
  await page.getByRole('button', { name: '保留原构图', exact: true }).click();
  await expect(preview).toHaveAttribute('aria-label', /Blue Hour/);
  await page.getByRole('button', { name: '确认此条' }).click();
  await page.getByRole('button', { name: '保存到我的档案' }).click();
  await expect(page.getByRole('heading', { name: '已保存 4 条记录' })).toBeVisible();
  await page.getByRole('button', { name: '返回档案' }).last().click();
  await expect(page.getByRole('link', { name: 'Parallel', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Blue Hour', exact: true })).toBeVisible();
});

test('diagonal texture continues in phase across the join without repeating the cover subject', async ({ page }) => {
  await page.goto('./#/import');
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 200; c.height = 200;
    const ctx = c.getContext('2d')!, data = ctx.createImageData(200,200);
    for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) {
      const n = (x + y) % 16 < 6 ? 35 : 225;
      data.data.set(x > 140 ? [255,0,0,255] : [n,n,n,255], (y * 200 + x) * 4);
    }
    ctx.putImageData(data,0,0); return c.toDataURL().split(',')[1];
  });
  const input = templateZip([{ name:'records.csv', data: new TextEncoder().encode(
    '团名,出道日期,作品/活动名,事件日期,类型,图片文件名\n纹理测试,2025-01-01,织纹,2025-01-03,专辑,cover.png') },
  { name:'cover.png', data:new Uint8Array(Buffer.from(png, 'base64')) }]);
  await page.getByLabel('导入 ZIP').setInputFiles({ name:'grid.zip', mimeType:'application/zip', buffer:Buffer.from(await input.arrayBuffer()) });
  await page.getByRole('button', { name:'读取文件' }).click();
  await page.getByRole('button', { name:'纹理延展', exact:true }).click();
  const preview = page.locator('.import-poster canvas');
  await expect(preview).toBeVisible();
  const metrics = await preview.evaluate(el => {
    const c = el as HTMLCanvasElement, pixels = c.getContext('2d')!.getImageData(0,0,c.width,c.height).data;
    const edge = c.width - c.height;
    let correct = 0, tested = 0, redCopies = 0;
    for (let y=0; y<c.height * .25; y++) for (let x=edge-100; x<edge; x++) {
      const srcX = Math.floor((x - edge) * 200 / c.height);
      const srcY = Math.floor(y * 200 / c.height);
      const phase = ((srcX + srcY) % 16 + 16) % 16;
      // Ignore transitions where the source resampler blends adjacent cells.
      if ([0,5,6,15].includes(phase)) continue;
      const i = (y*c.width + x)*4;
      if (pixels[i] > 200 && pixels[i+1] < 50) redCopies++;
      if ((pixels[i] < 130) === (phase < 6)) correct++;
      tested++;
    }
    return { agreement: correct / tested, redCopies };
  });
  expect(metrics.redCopies).toBe(0); expect(metrics.agreement, JSON.stringify(metrics)).toBeGreaterThan(.98);
});

test('a ruled background is continued automatically without copying the ink drawing', async ({ page }) => {
  await page.goto('./#/import');
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, 192, 192);
    ctx.fillStyle = '#d8d8d8';
    for (let y = 18; y < 185; y += 8) ctx.fillRect(6, y, 180, 2);
    ctx.fillStyle = '#bd163f';
    ctx.fillRect(36, 34, 67, 90);
    return canvas.toDataURL().split(',')[1];
  });
  const rows = [
    { name: 'records.csv', data: new TextEncoder().encode(
      '团名,出道日期,作品/活动名,事件日期,类型,图片文件名\n纹理测试,2025-01-01,线纸,2025-01-03,专辑,paper.png') },
    { name: 'paper.png', data: new Uint8Array(Buffer.from(png, 'base64')) },
  ];
  const file = await templateZip(rows);
  await page.getByLabel('导入 ZIP').setInputFiles({
    name: 'paper.zip', mimeType: 'application/zip', buffer: Buffer.from(await file.arrayBuffer()),
  });
  await page.getByRole('button', {name:'读取文件'}).click();
  await expect(page.locator('.import-material strong')).toHaveText('有规律的重复花纹');
  await expect(page.getByRole('button', {name:'纹理延展', exact:true})).toHaveAttribute('aria-pressed', 'true');
  const poster = page.getByRole('img', {name:'线纸 海报，日期 2025-01-03'});
  await expect(poster).toBeVisible();
  const counts = await poster.evaluate(el => {
    const canvas = el as HTMLCanvasElement, ctx = canvas.getContext('2d')!;
    const data = ctx.getImageData(8, 0, 1, canvas.height).data;
    let lines = 0, red = 0, dark = false;
    for (let i = 0; i < data.length; i += 4) {
      const next = data[i] < 235;
      if (next && !dark) lines++;
      if (data[i] - data[i + 1] > 20) red++;
      dark = next;
    }
    return { lines, red };
  });
  expect(counts.lines).toBeGreaterThanOrEqual(17);
  expect(counts.red).toBe(0);
});
