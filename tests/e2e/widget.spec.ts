import { expect, test } from '@playwright/test';
import { runInNewContext } from 'node:vm';

test('the Scriptable download uses cover art by size and can pin and unpin an archive record', async ({ request }) => {
  const response = await request.get('./re-debut-widget.js');
  expect(response.ok()).toBeTruthy();
  const script = await response.text();
  const settingsUrl = 'scriptable:///run/RE-DEBUT';
  const webAddress = 'https://example.com/';
  const files = new Map<string, string>();
  const clock = { timezone: 'UTC', boundary: 0 };
  const journey = (groupId: string, start: string) => ({
    groupId, start, segments: [{ at: Date.now(), offset: 0, speed: 1, paused: true, clock }]
  });

  class Color {
    constructor(readonly hex: string) {
      if (typeof hex !== 'string') throw new TypeError('Expected a hex color string');
      expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
    }
  }
  class Rect {
    constructor(readonly x: number, readonly y: number, readonly width: number, readonly height: number) {}
  }
  class Size {
    constructor(readonly width: number, readonly height: number) {}
  }
  type Artwork = { format: string; size: Size };
  class DrawContext {
    image?: Artwork;
    rect?: Rect;
    opaque = true;
    fills: Color[] = [];
    draws: Rect[] = [];
    color = new Color('#000000');
    drawImageInRect(image: Artwork, rect: Rect) { this.image = image; this.rect = rect; this.draws.push(rect); }
    setFillColor(color: Color) { this.color = color; }
    fillRect() { this.fills.push(this.color); }
    getImage() { return { image: this.image, rect: this.rect, fills: this.fills, draws: this.draws, opaque: this.opaque }; }
  }
  class TableRow {
    title = '';
    subtitle = '';
    onSelect?: () => void;
    addText(title: string, subtitle: string) { this.title = title; this.subtitle = subtitle; }
  }
  class WidgetFont {
    constructor(readonly name: string, readonly points: number) {}
    static semiboldSystemFont(points: number) { return new WidgetFont('semibold', points); }
    static mediumSystemFont(points: number) { return new WidgetFont('medium', points); }
    static boldMonospacedSystemFont(points: number) { return new WidgetFont('mono', points); }
    static boldSystemFont(points: number) { return new WidgetFont('sans', points); }
    static boldRoundedSystemFont(points: number) { return new WidgetFont('rounded', points); }
  }
  const statePath = '/re-debut-widget-v1.json';
  const run = async (size: 'small' | 'medium', action?: string) => {
    const labels: { value: string; textColor?: Color; font?: WidgetFont }[] = [];
    const images: { url?: string; source: ReturnType<DrawContext['getImage']> | Artwork; imageSize?: Size; tintColor?: Color }[] = [];
    let shown: ListWidget | undefined;
    const capture = (widget: ListWidget) => { shown = widget; };
    class Stack {
      layoutHorizontally() {}
      layoutVertically() {}
      centerAlignContent() {}
      bottomAlignContent() {}
      addSpacer() {}
      addStack() { return new Stack(); }
      addImage(source: (typeof images)[number]['source']) {
        const image = { url: '', source, applyFittingContentMode() {} };
        images.push(image);
        return image;
      }
      addText(value: string) { const entry = { value }; labels.push(entry); return entry; }
    }
    class ListWidget extends Stack {
      backgroundImage?: ReturnType<DrawContext['getImage']> | Artwork;
      backgroundGradient?: object;
      url?: string;
      setPadding() {}
      async presentSmall() { expect(size).toBe('small'); capture(this); }
      async presentMedium() { expect(size).toBe('medium'); capture(this); }
    }
    await runInNewContext('(async () => {\n' + script + '\n})()', {
      config: { runsInWidget: !action, widgetFamily: size },
      Color, DrawContext, Rect, Size, ListWidget,
      Font: WidgetFont,
      FileManager: { local: () => ({
        documentsDirectory: () => '/',
        joinPath: (directory: string, name: string) => directory + name,
        fileExists: (path: string) => files.has(path),
        readString: (path: string) => files.get(path),
        writeString: (path: string, data: string) => files.set(path, data)
      }) },
      Alert: class {
        title = '';
        message = '';
        actions: string[] = [];
        addAction(label: string) { this.actions.push(label); }
        addCancelAction() {}
        addTextField() {}
        textFieldValue() { return '2022.05.27'; }
        async presentSheet() {
          expect(this.title).toBe('RE:DEBUT 小组件');
          expect(this.actions).toContain(action);
          return this.actions.indexOf(action!);
        }
        async presentAlert() {
          if (!['选择档案记录', '已固定展示'].includes(this.title)) throw new Error(this.message);
          return 0;
        }
      },
      UITableRow: TableRow,
      UITable: class {
        rows: TableRow[] = [];
        addRow(row: TableRow) { this.rows.push(row); }
        async present() {
          expect(this.rows).toHaveLength(1);
          expect(this.rows[0]).toMatchObject({ title: 'Face the Sun', subtitle: '2022-05-27 · 专辑' });
          this.rows[0].onSelect?.();
        }
      },
      Data: { fromBase64String: (base64: string) => Buffer.from(base64, 'base64') },
      Image: { fromData: (bytes: Buffer): Artwork => ({
        format: bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpeg' : 'png',
        size: new Size(240, 240)
      }) },
      Point: class {},
      LinearGradient: class {},
      Request: class { async loadImage() { throw new Error('Offline'); } },
      URLScheme: { forRunningScript: () => settingsUrl },
      Script: { setWidget: capture, complete() {} }
    });
    return { shown, labels, images };
  };

  const small = await run('small', '预览小号');
  expect(small.labels.at(-1)).toMatchObject({ value: '2015.10.20', font: { name: 'SnellRoundhand-Bold' } });
  expect(small.shown?.backgroundImage).toMatchObject({
    image: { format: 'jpeg' }, rect: { x: 79, y: 61, width: 158 }, fills: [{ hex: '#ffffff' }]
  });

  const start = journey('seventeen', '2015-05-26');
  files.set(statePath, JSON.stringify({ journey: start, webAddress }));
  const medium = await run('medium', '预览中号');
  expect(medium.labels.at(-1)).toMatchObject({ value: '2015.05.26', textColor: { hex: '#0d1f79' } });
  expect(medium.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, rect: { x: 244, y: 56, width: 188 }, fills: [{ hex: '#a1a2a9' }] });
  expect(medium.shown?.url).toBe(webAddress);
  expect(medium.images[0]?.url).toBe(settingsUrl);

  await run('medium', '选择档案记录');
  expect(JSON.parse(files.get(statePath)!)).toMatchObject({ journey: start, pinnedRecords: { seventeen: 'seventeen-face-the-sun' } });
  const pinned = await run('medium');
  expect(pinned.labels.map(entry => entry.value)).toEqual(['Face the Sun', '档案记录', '2022.05.27']);
  expect(pinned.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, fills: [{ hex: '#eaeaea' }] });
  expect(pinned.labels.at(-1)?.font?.name).toBe('Georgia-Bold');

  await run('medium', '跟随历史旅程');
  expect(JSON.parse(files.get(statePath)!)).toMatchObject({ journey: start, pinnedRecords: {} });
  const restored = await run('medium');
  expect(restored.labels.at(-1)?.value).toBe('2015.05.26');

  files.set(statePath, JSON.stringify({ journey: journey('twice', '2015-10-20') }));
  const solid = await run('medium');
  expect(solid.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, fills: [{ hex: '#ffffff' }] });
  files.set(statePath, JSON.stringify({ journey: journey('ilife', '2020-07-19') }));
  expect((await run('medium')).shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' } });
  files.set(statePath, JSON.stringify({ journey: journey('izna', '2024-11-25') }));
  const izna = await run('medium');
  expect(izna.labels.map(entry => entry.value)).toEqual(['N/a', '第 1 天 · 已暂停', '2024.11.25']);
  expect(izna.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, fills: [{ hex: '#fefad5' }] });
  expect(izna.images).toHaveLength(1);
  files.set(statePath, JSON.stringify({ journey: journey('izna', '2026-09-02') }));
  const patterned = await run('small');
  expect(patterned.labels.at(-1)?.font?.name).toBe('rounded');
  expect(patterned.shown?.backgroundImage).toMatchObject({
    fills: [{ hex: '#c3d9ee' }],
    draws: expect.arrayContaining([{ x: 48, y: 0, width: 48, height: 48 }])
  });
  files.set(statePath, JSON.stringify({ journey: journey('itzy', '2024-01-08') }));
  const bornSmall = (await run('small')).images[1];
  const bornMedium = (await run('medium')).images[1];
  expect(bornSmall).toMatchObject({ imageSize: { width: 122 }, tintColor: { hex: '#e8655c' }, source: { opaque: false } });
  expect(bornMedium).toMatchObject({ imageSize: { width: 94 }, tintColor: { hex: '#e8655c' }, source: { opaque: false } });
  if ('draws' in bornSmall.source && 'draws' in bornMedium.source) {
    expect(bornSmall.source.draws).toHaveLength(10);
    expect(bornSmall.source.draws.every(rect => rect.y === 0)).toBe(true);
    expect(bornMedium.source.draws).toHaveLength(9);
    expect(bornMedium.source.draws.filter(rect => rect.y > 0)).toHaveLength(5);
  } else {
    throw new Error('Expected custom date images drawn by Scriptable');
  }

  files.set(statePath, JSON.stringify({ journey: journey('twice', '2015-10-21') }));
  const empty = await run('small');
  expect(empty.shown?.backgroundGradient).toBeDefined();
  expect(empty.labels[0]?.value).toBe('今日暂无日程');
  expect((await run('medium')).shown?.backgroundImage).toMatchObject({ format: 'jpeg' });
});
