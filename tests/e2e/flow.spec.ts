import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { runInNewContext } from 'node:vm';

async function chooseGroup(page: Page, label: string) {
  await page.getByRole('combobox', { name: '切换团体' }).click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

test('mobile journey, archive, detail, favorites and saved progress', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.route(url => url.hostname === 'twice.jype.com' && url.pathname === '/_next/image', route =>
    route.fulfill({ path: 'public/icon-192.png', contentType: 'image/png' }));
  await page.goto('./');
  await expect(page.getByRole('heading', { name: '回到出道那天' })).toBeVisible();
  await page.getByRole('button', { name: /TWICE/ }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();
  await expect(page.getByRole('heading', { name: '2015.10.20' })).toBeVisible();
  const releaseCover = page.locator('.record img');
  await expect(releaseCover).toHaveAttribute('src', /THE_STORY_BEGINS/);
  await expect.poll(() => releaseCover.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('link', { name: '历史日历' }).click();
  await expect(page.getByRole('button', { name: '2015 年 10 月 20 日 有收录事件' }).locator('img'))
    .toHaveAttribute('src', /THE_STORY_BEGINS/);
  await expect(page.getByRole('link', { name: 'THE STORY BEGINS' })).toBeVisible();
  await page.getByRole('link', { name: '返回旅程' }).click();
  await page.getByRole('button', { name: '7×' }).click();
  await page.getByRole('button', { name: '暂停' }).click();
  const snapshot = await page.evaluate(() => JSON.parse(localStorage.getItem('re-debut:v1')!).journey);
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await page.getByRole('searchbox').fill('the feels');
  await expect(page.locator('.record')).toHaveCount(1);
  await page.getByRole('link', { name: 'The Feels', exact: true }).click();
  await page.getByRole('button', { name: '标记已看' }).click();
  await page.getByRole('button', { name: '收藏', exact: true }).click();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  await expect(page.getByRole('link', { name: 'The Feels', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '下载主安装包' })).toBeVisible();
  await page.getByText('手动安装', { exact: true }).click();
  const widgetLink = page.getByRole('link', { name: '下载小组件脚本' });
  await expect(widgetLink).toBeVisible();
  const widget = await page.request.get(new URL((await widgetLink.getAttribute('href'))!, page.url()).href);
  expect(widget.ok()).toBeTruthy();
  const script = await widget.text();
  let widgetMenu = '';
  await runInNewContext('(async () => {\n' + script + '\n})()', {
    config: { runsInWidget: false },
    FileManager: { local: () => ({
      documentsDirectory: () => '/',
      joinPath: (dir: string, name: string) => dir + name,
      fileExists: () => false,
      writeString: () => {}
    }) },
    Alert: class {
      title = '';
      addAction() {}
      addCancelAction() {}
      async presentSheet() { widgetMenu = this.title; return -1; }
    },
    Script: { complete() {} }
  });
  expect(widgetMenu).toBe('RE:DEBUT 小组件');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('re-debut:v1')!).journey)).toEqual(snapshot);
  await page.reload();
  await expect(page.getByRole('link', { name: 'The Feels', exact: true })).toBeVisible();
  await page.getByRole('link', { name: '旅程', exact: true }).click();
  await expect(page.getByRole('button', { name: '7×' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '恢复' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('the journey shows its group mark and the calendar control expands around a fixed icon', async ({ page }) => {
  await page.route(url => url.hostname !== '127.0.0.1', route =>
    route.fulfill({ path: 'public/icon-192.png', contentType: 'image/png' }));
  await page.goto('./');
  await page.getByRole('button', { name: /SEVENTEEN/ }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();
  await expect(page.locator('.cover--original')).toBeVisible();

  const cover = page.locator('.cover--journey');
  const badge = cover.locator(':scope > .kicker');
  const checkBadgePlacement = async (top: number, left: number) => {
    const poster = (await cover.boundingBox())!;
    const badgeBox = (await badge.boundingBox())!;
    const date = (await cover.locator('.date-heading').boundingBox())!;
    expect(badgeBox.y - poster.y).toBe(top);
    expect(badgeBox.x - poster.x).toBe(left);
    expect(date.y).toBeGreaterThan(badgeBox.y + badgeBox.height);
  };
  await expect(badge).toContainText('SEVENTEEN');
  await checkBadgePlacement(25, 49);

  const mark = badge.locator('.journey-group-mark');
  await expect(mark).toHaveCSS('mask-image', /^url\(/);
  await expect(mark).toHaveCSS('width', '17px');
  const firstMark = await mark.evaluate(element => getComputedStyle(element).maskImage);
  const control = page.getByRole('link', { name: '历史日历', exact: true });
  const icon = control.locator('svg');
  const label = control.locator('.cover-calendar-label');
  const closed = (await control.boundingBox())!;
  const originalIcon = (await icon.boundingBox())!;
  const iconColor = await icon.evaluate(element => getComputedStyle(element).color);
  expect(closed.width).toBe(closed.height);
  await expect(label).toHaveCSS('opacity', '0');
  await control.hover();
  await expect.poll(async () => (await control.boundingBox())!.width).toBeGreaterThan(closed.width + 40);
  await expect(label).toHaveCSS('opacity', '1');
  expect(await icon.boundingBox()).toEqual(originalIcon);
  await expect(icon).toHaveCSS('color', iconColor);
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await control.boundingBox())!.width).toBe(closed.width);

  await control.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(control).toBeFocused();
  await expect(label).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '历史日历' })).toBeVisible();

  await chooseGroup(page, 'TWICE');
  await page.getByRole('link', { name: '返回旅程' }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();
  const secondMark = await mark.evaluate(element => getComputedStyle(element).maskImage);
  expect(secondMark).not.toBe(firstMark);
  await page.setViewportSize({ width: 320, height: 780 });
  await checkBadgePlacement(14, 15);
});

test('archive cards expose journey actions without opening the record details', async ({ page }) => {
  await page.clock.install({ time: Date.parse('2026-01-02T12:00:00Z') });
  await page.setViewportSize({ width: 320, height: 780 });
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  await page.goto('./#/archive');
  const findActions = async (title: string) => {
    await page.getByRole('searchbox').fill(title);
    const actions = page.getByRole('group', { name: title + '的旅程操作' });
    await expect(actions.getByRole('button', { name: '从这里开始' })).toBeVisible();
    await expect(actions.getByRole('button', { name: '跳到这一天' })).toBeVisible();
    return actions;
  };
  const archive = () => page.getByRole('link', { name: '档案馆', exact: true }).click();
  const feels = await findActions('The Feels');
  await feels.getByRole('button', { name: '从这里开始' }).click();
  await expect(page.getByRole('heading', { name: '2021.10.01' })).toBeVisible();
  await expect(page.getByText('第 1 个历史日', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: '7×' }).click();
  await page.getByRole('button', { name: '暂停' }).click();

  await archive();
  const debut = await findActions('THE STORY BEGINS');
  page.once('dialog', dialog => dialog.dismiss());
  await debut.getByRole('button', { name: '从这里开始' }).click();
  await expect(page.getByRole('heading', { name: '档案馆' })).toBeVisible();
  await debut.getByRole('button', { name: '跳到这一天' }).click();
  await expect(page.getByRole('heading', { name: '2015.10.20' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'THE STORY BEGINS', exact: true })).toBeVisible();
  await expect(page.getByText(/起点前/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '2015.10.20' })).toBeVisible();
  await expect(page.getByRole('button', { name: '7×' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '恢复' })).toBeVisible();
  await page.getByRole('link', { name: '我的', exact: true }).click();
  await expect(page.getByLabel('历史起点')).toHaveValue('2021-10-01');

  await archive();
  await chooseGroup(page, 'iLiFE!');
  await findActions('iLiFE! 首场无观众公演');
  await page.getByRole('link', { name: 'iLiFE! 首场无观众公演', exact: true }).click();
  await page.getByRole('button', { name: '从这里开始' }).click();
  await expect(page.getByRole('heading', { name: '2020.06.27' })).toBeVisible();
  await expect(page.getByText('第 1 个历史日', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.reload();
  await expect(page.getByRole('heading', { name: '2020.06.27' })).toBeVisible();
});

test('an offline reload keeps the journey controls on the SEVENTEEN record', async ({ page, context }) => {
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  await page.goto('./#/record/seventeen-debut');
  await expect(page.getByRole('button', { name: '从这里开始' })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: '从这里开始' })).toBeVisible();
  await expect(page.getByRole('button', { name: '跳到这一天' })).toBeVisible();
});

test('desktop landing and archive pass automated WCAG contrast and semantics checks', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.route(url => ['twice.jype.com', 's3-aop.plusmember.jp'].includes(url.hostname), route => route.abort());
  await page.goto('./');
  const check = async () => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await check();
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await expect(page.getByRole('heading', { name: '档案馆' })).toBeVisible();
  const fallbackCover = page.locator('.record').first().locator('img');
  await expect.poll(() => fallbackCover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(fallbackCover).toHaveAttribute('alt', '');
  await check();
});

test('a narrow release page loads the bundled handwriting and reflows bilingual text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route(url => url.hostname === 'twice.jype.com', route => route.abort());
  await page.goto('./#/typography');
  await page.getByRole('radio', { name: '圆润手记', exact: true }).check();
  await page.getByRole('button', { name: '应用到网页' }).click();
  await page.goto('./#/record/formula');
  const heading = page.getByRole('heading', { name: 'Formula of Love: O+T=<3', exact: true });
  await expect(heading).toHaveAttribute('lang', 'en');
  expect(await heading.evaluate(async element => {
    await document.fonts.ready;
    return getComputedStyle(element).fontFamily.includes('Courgette') &&
      [...document.fonts].some(face => face.family === 'Courgette' && face.status === 'loaded');
  })).toBe(true);
  await expect(page.getByRole('listitem')).toHaveCount(9);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('iLiFE! opens at the stage debut and retains Japanese release titles', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  await page.goto('./');
  await page.getByRole('button', { name: /iLiFE!/ }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();
  await expect(page.getByRole('heading', { name: '2020.07.19' })).toBeVisible();
  await page.getByRole('link', { name: '历史日历' }).click();
  await expect(page.getByRole('button', { name: '2020 年 7 月 19 日 有收录事件' })).toHaveAttribute('aria-current', 'date');
  const activities = page.getByRole('region', { name: '已走过的活动' });
  await expect(activities.getByRole('link')).toHaveText(['iLiFE! 舞台出道', 'iLiFE! 首场无观众公演', '星色トラベラー']);
  await expect(page.getByRole('link', { name: 'むげんだいすき' })).toHaveCount(0);
  await page.getByRole('button', { name: '上个月' }).click();
  await expect(activities.getByRole('link')).toHaveCount(3);
  await page.getByRole('button', { name: '2020 年 6 月 27 日 有收录事件' }).click();
  await expect(page.getByRole('link', { name: 'iLiFE! 首场无观众公演' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'iLiFE! 舞台出道' })).toHaveCount(0);
  await page.getByRole('button', { name: '查看全部' }).click();
  await expect(activities.getByRole('link')).toHaveCount(3);
  await page.getByRole('button', { name: '回到当前历史日' }).click();
  await page.getByRole('button', { name: '2020 年 7 月 20 日', exact: true }).click();
  await expect(page.getByText('旅程尚未到达这一天。')).toBeVisible();
  await page.getByRole('button', { name: '查看全部' }).click();
  await expect(activities.getByRole('link')).toHaveCount(3);
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await expect(page.getByRole('link', { name: 'THE STORY BEGINS' })).toHaveCount(0);
  await page.getByRole('searchbox').fill('アイドルライフエクストラパック');
  await page.getByRole('link', { name: 'アイドルライフエクストラパック', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'ja');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('group selection scopes the calendar, archive, and saved progress at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  await page.goto('./');
  await page.getByRole('button', { name: /TWICE/ }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();
  await page.getByRole('button', { name: '7×' }).click();
  await page.getByRole('button', { name: '暂停' }).click();
  await page.getByRole('button', { name: '收藏 THE STORY BEGINS' }).click();
  const switcher = page.getByRole('combobox', { name: '切换团体' });
  await chooseGroup(page, 'SEVENTEEN');
  await expect(page.getByRole('button', { name: /SEVENTEEN/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '开启旅程' }).click();
  await expect(page.getByRole('heading', { name: '2015.05.26' })).toBeVisible();
  await page.getByRole('link', { name: '历史日历' }).click();
  await expect(page.getByRole('button', { name: '2015 年 5 月 26 日 有收录事件' })).toHaveAttribute('aria-current', 'date');
  await expect(page.getByRole('link', { name: 'SEVENTEEN 正式出道' })).toBeVisible();
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await expect(page.getByRole('link', { name: '17 CARAT', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'THE STORY BEGINS' })).toHaveCount(0);
  await chooseGroup(page, 'BLACKPINK');
  await expect(page.getByRole('link', { name: 'SQUARE ONE', exact: true })).toBeVisible();
  await chooseGroup(page, 'ITZY');
  await expect(page.getByRole('link', { name: 'IT’z Different', exact: true })).toBeVisible();
  await page.reload();
  await expect(switcher).toHaveText('ITZY');
  await chooseGroup(page, 'TWICE');
  await page.getByRole('link', { name: '旅程', exact: true }).click();
  await expect(page.getByRole('button', { name: '7×' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '恢复' })).toBeVisible();
  await expect(page.getByRole('button', { name: '取消收藏 THE STORY BEGINS' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('izna starts at N/a and can jump to another release from its archive', async ({ page }) => {
  await page.route(url => url.hostname !== '127.0.0.1', route =>
    route.fulfill({ path: 'src/assets/bundled-covers/izna-n-a.jpg', contentType: 'image/jpeg' }));
  await page.goto('./');
  await page.getByRole('button', { name: /izna/i }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();
  await expect(page.getByRole('heading', { name: '2024.11.25' })).toBeVisible();
  await expect(page.locator('.cover--original img.cover-original')).toHaveAttribute('src', /198704245831_Cover/);
  await expect(page.locator('.cover--journey .journey-group-mark')).toBeVisible();
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await expect(page.getByRole('link', { name: 'SET THE TEMPO', exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill('SIGN');
  await page.getByRole('group', { name: 'SIGN的旅程操作' }).getByRole('button', { name: '跳到这一天' }).click();
  await expect(page.locator('.cover--original .date-heading')).toHaveAccessibleName('2025.03.31');
  await expect(page.locator('.cover--original .date-heading')).toHaveCSS('font-family', /REDEBUT Cover Date izna-sign/);
  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await page.getByRole('searchbox').fill('HANDLE WITH CARE');
  await page.getByRole('group', { name: 'HANDLE WITH CARE的旅程操作' }).getByRole('button', { name: '跳到这一天' }).click();
  const patternCover = page.locator('.cover--original[data-pattern="tile"]');
  await expect(patternCover).toHaveAttribute('data-date-style', 'rounded');
  await expect(patternCover.locator('.cover-extension img')).toBeVisible();
  await expect(patternCover.locator('.cover-original')).toHaveCSS('box-shadow', 'none');
});

test('lettering, solid-background objects, and photos display the original cover and a sampled background', async ({ page }) => {
  await page.addInitScript(() => {
    const journey = (groupId: string, start: string) => ({
      groupId, start, segments: [{ at: Date.now(), offset: 0, speed: 1, paused: true, clock: { timezone: 'UTC', boundary: 0 } }]
    });
    localStorage.setItem('re-debut:v1', JSON.stringify({
      version: 1, groupId: 'itzy', marks: {}, journey: journey('itzy', '2024-01-08'),
      otherJourneys: { blackpink: journey('blackpink', '2026-02-27'), ilife: journey('ilife', '2020-07-19') }
    }));
  });
  await page.route(url => url.hostname !== '127.0.0.1', route =>
    route.fulfill({ path: 'public/icon-192.png', contentType: 'image/png' }));
  await page.goto('./');
  const cover = page.locator('.cover--original');
  const original = cover.locator('img.cover-original');
  const date = cover.locator('.date-heading');
  await expect(date).toHaveAccessibleName('2024.01.08');
  await expect(cover).toHaveCSS('background-color', 'rgb(30, 13, 12)');
  await expect(cover).toHaveCSS('background-image', 'none');
  await expect(date).toHaveCSS('color', 'rgb(232, 101, 92)');
  await expect(cover).toHaveAttribute('data-date-layout', 'trailing');
  await expect(date).toHaveCSS('font-family', /REDEBUT Cover Date itzy-born-to-be/);
  const [loaded, yearRight, monthRight] = await date.evaluate(async heading => {
    await document.fonts.ready;
    const font = [...document.fonts].find(face => face.family === 'REDEBUT Cover Date itzy-born-to-be Color');
    const lines = [...heading.querySelectorAll('time span')];
    return [font?.status === 'loaded', ...lines.map(line => line.getBoundingClientRect().right)] as const;
  });
  expect(loaded).toBe(true);
  expect(yearRight).toBe(monthRight);
  await expect(original).toHaveAttribute('src', /^https:\/\/itzy\.jype\.com\/|itzy-born-to-be-.*\.jpg$|^data:image\/jpeg/);
  await expect(cover).toHaveCSS('box-shadow', 'none');
  await expect(original).toHaveCSS('box-shadow', 'none');
  for (const width of [1224, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 780 });
    const frame = (await cover.boundingBox())!;
    const art = (await original.boundingBox())!;
    expect(Math.abs(art.y - frame.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(art.y + art.height - frame.y - frame.height)).toBeLessThanOrEqual(1);
    expect(Math.abs(art.x + art.width - frame.x - frame.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(art.height - art.width)).toBeLessThanOrEqual(1); // The supplied test image is square.
    const [year, monthDay] = await date.locator('time > span').evaluateAll(lines =>
      lines.map(line => {
        const rect = line.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      }));
    expect(year.width).toBeGreaterThan(year.height);
    expect(monthDay.width).toBeGreaterThan(monthDay.height);
    expect(Math.max(year.x + year.width, monthDay.x + monthDay.width)).toBeLessThanOrEqual(art.x + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  await chooseGroup(page, 'BLACKPINK');
  await expect(date).toHaveAccessibleName('2026.02.27');
  await expect(cover).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(date).toHaveCSS('color', 'rgb(230, 159, 177)');
  await expect(cover).toHaveAttribute('data-date-layout', 'inline');
  await expect(date.locator('.painted-date-divider')).toBeHidden();
  const lines = date.locator('time > span');
  await expect.poll(() => lines.evaluateAll(elements => {
    const [year, monthDay] = elements.map(line => line.getBoundingClientRect());
    return monthDay.y > year.y + year.height * 0.75;
  })).toBe(true);
  await page.setViewportSize({ width: 1440, height: 780 });
  await expect(date.locator('.painted-date-divider')).toBeVisible();
  await expect.poll(() => lines.evaluateAll(elements => {
    const [year, monthDay] = elements.map(line => line.getBoundingClientRect());
    return Math.abs(year.y - monthDay.y) <= 1 && monthDay.x >= year.right - 1;
  })).toBe(true);

  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await page.getByRole('searchbox').fill('THE ALBUM');
  await page.getByRole('group', { name: 'THE ALBUM的旅程操作' })
    .getByRole('button', { name: '跳到这一天' }).click();
  await expect(original).toHaveAttribute('src', /blackpink-album-thealbum\.jpg$/);
  await expect(cover).toHaveCSS('background-color', 'rgb(21, 10, 14)');
  await expect(date).toHaveCSS('font-family', /REDEBUT Cover Date blackpink-the-album/);

  await page.getByRole('link', { name: '档案馆', exact: true }).click();
  await page.getByRole('searchbox').fill('Ice Cream');
  await page.getByRole('group', { name: 'Ice Cream (with Selena Gomez)的旅程操作' })
    .getByRole('button', { name: '跳到这一天' }).click();
  await expect(date).toHaveAccessibleName('2020.08.28');
  await expect(date.locator('.painted-date-line')).toHaveCount(2);
  await expect(date.locator('.painted-date-line i').first()).toHaveCSS('background-image', /blackpink-ice-cream/);
  const coloredLines = await date.locator('.painted-date-line').evaluateAll(lines =>
    lines.map(line => getComputedStyle(line.querySelector('i')!).backgroundPosition)
  );
  expect(coloredLines[0]).not.toBe(coloredLines[1]);

  await chooseGroup(page, 'iLiFE!');
  await expect(date).toHaveAccessibleName('2020.07.19');
  await expect(original).toHaveCSS('filter', 'none');
});

test('portraits and collages on solid backgrounds use the original cover and release-specific date styling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.route(url => url.hostname === 'twice.jype.com' && url.pathname === '/_next/image', route =>
    route.request().url().includes('TWICE_SIGNAL') ? route.abort()
      : route.fulfill({ path: 'public/icon-192.png', contentType: 'image/png' }));
  await page.goto('./');
  await page.getByRole('button', { name: /TWICE/ }).click();
  await page.getByRole('button', { name: '开启旅程' }).click();

  const cover = page.locator('.cover--original');
  const image = cover.locator('img.cover-original');
  const date = cover.locator('.date-heading');
  await expect(image).toHaveAttribute('src', /^https:\/\/twice\.jype\.com\/.*THE_STORY_BEGINS/);
  await expect(image).toHaveCSS('filter', 'none');
  await expect(cover).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(cover).toHaveCSS('background-image', 'none');
  await expect(date).toHaveCSS('color', 'rgb(161, 34, 90)');
  await expect(date).toHaveCSS('font-family', /REDEBUT Cover Date story-begins/);

  const jumpTo = async (title: string) => {
    await page.getByRole('link', { name: '档案馆', exact: true }).click();
    await page.getByRole('searchbox').fill(title);
    await page.getByRole('group', { name: title + '的旅程操作' })
      .getByRole('button', { name: '跳到这一天' }).click();
  };
  await jumpTo('Merry & Happy');
  await expect(image).toHaveAttribute('src', /merry-happy-.*\.jpg$|^data:image\/jpeg/);
  await expect(date).toHaveAccessibleName('2017.12.11');
  await expect(cover).toHaveCSS('background-color', 'rgb(1, 97, 59)');
  await expect(date).toHaveCSS('color', 'rgb(255, 248, 222)');
  await expect(date).toHaveCSS('font-family', /REDEBUT Cover Date merry-happy/);
  await expect.poll(() => cover.evaluate(async panel => {
    await document.fonts.ready;
    const coverImage = panel.querySelector<HTMLImageElement>('.cover-original')!;
    await coverImage.decode();
    const coverLeft = coverImage.getBoundingClientRect().left;
    return [...panel.querySelectorAll('.date-heading time span')].every(line => {
      const range = document.createRange();
      range.selectNodeContents(line);
      return range.getBoundingClientRect().right < coverLeft;
    });
  })).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  // This cover font has tall line metrics. Both rows must fit between the group badge and controls.
  await jumpTo('MOONLIGHT SUNRISE');
  await expect(date).toHaveAccessibleName('2023.01.20');
  for (const width of [320, 1224]) {
    await page.setViewportSize({ width, height: 780 });
    await expect.poll(() => cover.evaluate(async panel => {
      await document.fonts.ready;
      const badge = panel.querySelector('.kicker')!.getBoundingClientRect();
      const date = panel.querySelector('time')!.getBoundingClientRect();
      const tools = panel.parentElement!.querySelector('.journey-poster-tools')!.getBoundingClientRect();
      return date.top >= badge.bottom - 1 && date.bottom <= Math.min(tools.top, panel.getBoundingClientRect().bottom) + 1;
    })).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 780 });
  await jumpTo('BETWEEN 1&2');
  await expect(image).toHaveCount(0);
  await expect(cover.locator('.cover-panorama img')).toHaveAttribute('src', /between\.panorama-.*\.webp$|^data:image\/webp/);
  await expect(cover).toHaveAttribute('data-pattern', 'field');
  await expect(cover).toHaveCSS('background-color', 'rgb(241, 215, 188)');
  await expect(date).toHaveCSS('color', 'rgb(107, 36, 56)');
  await expect(date).toHaveCSS('font-family', /REDEBUT Cover Date between/);

  await jumpTo('With YOU-th');
  await expect(cover).toHaveAttribute('data-date-cover', 'with-you-th');
  await expect(date).toHaveCSS('font-family', /REDEBUT Cover Date with-you-th/);
  await expect(date).toHaveAccessibleName('2024.02.23');
  await expect.poll(() => date.evaluate(() => {
    return [...document.fonts].some(face => face.family === 'REDEBUT Cover Date with-you-th Color' && face.status === 'loaded');
  })).toBe(true);

  await jumpTo('SIGNAL');
  await expect(page.getByRole('heading', { name: '2017.05.15' })).toBeVisible();
  await expect(cover.locator('.cover-original')).toBeVisible();
  await expect(cover.locator('.cover-original')).toHaveAttribute('src', /signal-.*\.jpg$|^data:image\/jpeg/);
  await expect(page.getByRole('heading', { name: '2017.05.15' })).toHaveCSS('font-family', /REDEBUT Cover Date signal/);
});

test('material extensions join the original at every viewport and illustrated scenes keep their framing', async ({ page }) => {
  await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
  for (const id of ['ive-eleven-jp', 'ive-eleven', 'aespa-black-mamba', 'aespa-armageddon', 'izna-fancon', 'izna-handle-with-care', 'lane-one']) {
    await page.goto('./#/record/' + id);
    await page.getByRole('button', { name: '跳到这一天' }).click();
    const poster = page.locator('.journey-poster[data-extension="' + id + '"]');
    const extension = poster.locator('.cover-extension img');
    await extension.evaluate((image: HTMLImageElement) => image.decode());
    await poster.locator('.cover-original').evaluate((image: HTMLImageElement) => image.decode());
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const gap = await poster.evaluate(p => {
        const cover = p.querySelector('.cover')!;
        const panel = cover.getBoundingClientRect();
        const clip = p.querySelector('.cover-extension')!.getBoundingClientRect();
        const field = p.querySelector('.cover-extension img')!.getBoundingClientRect();
        const art = p.querySelector('.cover-original')!.getBoundingClientRect();
        const join = art.left + art.height / 8;
        return Math.max(Math.abs(panel.left + cover.clientLeft - clip.left), Math.abs(clip.right - join),
          Math.abs(field.right - join), Math.abs(field.top - art.top), Math.abs(field.bottom - art.bottom),
          Math.max(0, field.left - clip.left));
      });
      expect(gap, id + ' at ' + width + 'px').toBeLessThan(1);
    }
  }
  await page.goto('./#/record/ive-will');
  await page.getByRole('button', { name: '跳到这一天' }).click();
  await expect(page.getByRole('heading', { name: '2024.04.12' })).toBeVisible();
  await expect(page.locator('.cover-extension')).toHaveCount(0);
});

for (const [groupName, debutDate, debutCover, release, date] of [
  ['IVE', '2021.12.01', 'ive-eleven', 'LOVE DIVE', '2022.04.05'],
  ['aespa', '2020.11.17', 'aespa-black-mamba', 'Supernova', '2024.05.13']
]) {
  test(groupName + ' has an independent journey and local covers for its archive', async ({ page }) => {
    await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
    await page.goto('./');
    await page.getByRole('button', { name: new RegExp('^' + groupName + ' ') }).click();
    await page.getByRole('button', { name: '开启旅程' }).click();
    await expect(page.getByRole('heading', { name: debutDate })).toBeVisible();
    const poster = page.locator('.cover--original');
    await expect(poster).toHaveAttribute('data-date-cover', debutCover);
    await expect(poster.locator('.journey-group-mark')).toBeVisible();
    await expect.poll(() => poster.locator('.cover-original').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

    await page.getByRole('link', { name: '档案馆', exact: true }).click();
    await page.getByRole('searchbox').fill(release);
    await page.getByRole('group', { name: release + '的旅程操作', exact: true })
      .getByRole('button', { name: '跳到这一天' }).click();
    await expect(page.getByRole('heading', { name: date })).toBeVisible();
    await page.getByRole('link', { name: '历史日历', exact: true }).click();
    await expect(page.getByRole('link', { name: release, exact: true })).toBeVisible();
    await expect.poll(() => page.locator('[aria-current="date"] .day-art').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  });
}

test('the history artwork and theme follow the date, with defaults for failed or empty days', async ({ page }) => {
  const at = Date.parse('2026-01-02T12:00:00Z');
  const day = 86_400_000;
  await page.clock.install({ time: at });
  await page.setViewportSize({ width: 375, height: 790 });
  await page.addInitScript(startedAt => {
    localStorage.setItem('re-debut:v1', JSON.stringify({
      version: 1, groupId: 'ilife', marks: {}, journey: {
        groupId: 'ilife', start: '2024-04-17',
        segments: [{ at: startedAt, offset: 0, speed: 7, paused: false, clock: { timezone: 'UTC', boundary: 0 } }]
      }
    }));
  }, at);
  await page.route(url => url.hostname !== '127.0.0.1', route => {
    const url = route.request().url();
    return /4582649138741|4582649139007/.test(url)
      ? route.fulfill({ path: 'public/icon-192.png', contentType: 'image/png' })
      : route.abort();
  });
  await page.goto('./');
  const root = page.locator('html');
  const poster = page.locator('.cover--original');
  const photo = poster.locator('.cover-original');
  await expect(photo).toHaveAttribute('src', /4582649138741/);
  await expect(photo).toHaveCSS('filter', 'none');
  await expect(photo).toHaveCSS('box-shadow', 'none');
  const date = page.getByRole('heading', { name: '2024.04.17' });
  await expect(date.locator('time')).toHaveAttribute('datetime', '2024-04-17');
  await expect(date.locator('time span')).toHaveText(['2024', '04.17']);
  await expect(root).toHaveAttribute('data-history-theme', 'artwork');
  await expect(root).toHaveCSS('--history-hue', '210');
  await expect(root).toHaveCSS('--history-saturation', '34%');

  await page.clock.fastForward(day);
  await expect(page.getByRole('heading', { name: '2024.04.24' })).toBeVisible();
  const original = page.locator('.cover--original');
  await expect(original.locator('img.cover-original')).toHaveAttribute('src', /4582649139007/);
  await expect(original.locator('.date-heading time span')).toHaveText(['2024', '04.24']);
  await expect(original).toHaveCSS('background-color', 'rgb(255, 231, 243)');
  await expect(root).toHaveCSS('--history-hue', '345');
  await expect(root).toHaveCSS('--history-saturation', '29%');

  await page.clock.fastForward(day);
  await expect(page.getByRole('heading', { name: '2024.05.01' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'キスハグ侵略者!' })).toBeVisible();
  await expect(poster).toHaveAttribute('data-pattern', 'tile');
  await expect(photo).toHaveCSS('box-shadow', 'none');
  await expect(photo).toHaveAttribute('src', /ilife-kiss-hug-.*\.jpg$|^data:image\/jpeg/);

  await page.clock.fastForward(day);
  await expect(page.getByRole('heading', { name: '2024.05.08' })).toBeVisible();
  await expect(page.getByText('今天没有已收录的新事件')).toBeVisible();
  await expect(page.locator('.cover-visual')).toBeVisible();
  await expect(root).not.toHaveAttribute('data-history-theme');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
