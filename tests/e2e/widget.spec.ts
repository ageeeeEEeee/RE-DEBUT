import { expect, test } from '@playwright/test';
import { runInNewContext } from 'node:vm';

test('the Scriptable download uses cover art by size and can pin and unpin an archive record', async ({ request }) => {
  const response = await request.get('./re-debut-widget.js');
  expect(response.ok()).toBeTruthy();
  const script = await response.text();
  expect(Buffer.byteLength(script)).toBeLessThan(1_500_000);
  expect(script).not.toContain('data:image/');
  const packResponse = await request.get('./re-debut-artwork.json');
  expect(packResponse.ok()).toBeTruthy();
  const pack = await packResponse.text();
  const artwork = new Map<string, Buffer>();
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
  class MockPath {
    moves: { x: number; y: number }[] = [];
    move(point: { x: number; y: number }) { this.moves.push(point); }
    addLine() {}
    addQuadCurve() {}
    closeSubpath() {}
  }
  type Artwork = { format: string; size: Size };
  class DrawContext {
    image?: Artwork;
    rect?: Rect;
    opaque = true;
    fills: Color[] = [];
    draws: Rect[] = [];
    paths: MockPath[] = [];
    color = new Color('#000000');
    drawImageInRect(image: Artwork, rect: Rect) { this.image = image; this.rect = rect; this.draws.push(rect); }
    addPath(path: MockPath) { this.paths.push(path); }
    fillPath() { this.fills.push(this.color); }
    setFillColor(color: Color) { this.color = color; }
    fillRect() { this.fills.push(this.color); }
    getImage() { return { image: this.image, rect: this.rect, fills: this.fills, draws: this.draws, paths: this.paths, opaque: this.opaque }; }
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
    let reads = 0;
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
        joinPath: (directory: string, name: string) => directory.replace(/\/$/, '') + '/' + name,
        fileExists: (path: string) => files.has(path) || artwork.has(path),
        readString: (path: string) => files.get(path),
        createDirectory() {},
        readImage: (path: string): Artwork => {
          reads++;
          const bytes = artwork.get(path)!;
          return { format: bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpeg' : 'png', size: new Size(240, 240) };
        },
        write: (path: string, bytes: Buffer) => artwork.set(path, bytes),
        move: (from: string, to: string) => { artwork.set(to, artwork.get(from)!); artwork.delete(from); },
        remove: (path: string) => artwork.delete(path),
        writeString: (path: string, data: string) => files.set(path, data)
      }) },
      DocumentPicker: { openFile: async () => '/downloads/re-debut-artwork.json' },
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
          if (!['选择档案记录', '已固定展示', '图片资源已就绪'].includes(this.title)) throw new Error(this.message);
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
      Point: class { constructor(readonly x: number, readonly y: number) {} },
      Path: MockPath,
      LinearGradient: class {},
      Request: class { async loadImage() { throw new Error('Offline'); } },
      URLScheme: { forRunningScript: () => settingsUrl },
      Script: { setWidget: capture, complete() {} }
    });
    if (!action) expect(reads).toBeLessThanOrEqual(5);
    return { shown, labels, images };
  };

  const withoutResources = await run('small');
  expect(withoutResources.shown?.backgroundGradient).toBeDefined();
  expect(withoutResources.labels.length).toBeGreaterThan(0);
  const previousState = files.get(statePath);
  files.set('/downloads/re-debut-artwork.json', pack);
  await run('small', '安装或更新图片资源');
  expect(artwork.size).toBe(JSON.parse(pack).images.length);
  expect(files.get(statePath)).toBe(previousState);

  const small = await run('small', '预览小号');
  expect(small.images[1]?.source).toMatchObject({ draws: Array.from({ length: 10 }, () => expect.any(Rect)), opaque: false });
  expect(small.shown?.backgroundImage).toMatchObject({
    image: { format: 'jpeg' }, draws: [new Rect(79, 61, 158, 158)], fills: [{ hex: '#ffffff' }]
  });

  const start = journey('seventeen', '2015-05-26');
  files.set(statePath, JSON.stringify({ journey: start, webAddress }));
  const medium = await run('medium', '预览中号');
  expect(medium.images[1]?.source).toMatchObject({ draws: expect.arrayContaining([expect.any(Rect)]), opaque: false });
  expect(medium.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, draws: [new Rect(360, 0, 316, 316), expect.any(Rect)], fills: [{ hex: '#bbbfcb' }] });
  const background = medium.shown!.backgroundImage!;
  if (!('draws' in background)) throw new Error('Expected a composed cover and material');
  const material = background.draws[1];
  expect(material.x + material.width).toBe(360 + 316 / 8);
  expect(medium.shown?.url).toBe(webAddress);
  expect(medium.images[0]?.url).toBe(settingsUrl);

  await run('medium', '选择档案记录');
  expect(JSON.parse(files.get(statePath)!)).toMatchObject({ journey: start, pinnedRecords: { seventeen: 'seventeen-face-the-sun' } });
  const pinned = await run('medium');
  expect(pinned.labels.map(entry => entry.value)).toEqual(['Face the Sun', '档案记录']);
  expect(pinned.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, fills: [{ hex: '#f0eeed' }] });
  expect(pinned.images[1]?.source).toMatchObject({ opaque: false, draws: expect.arrayContaining([expect.any(Rect)]) });

  await run('medium', '跟随历史旅程');
  expect(JSON.parse(files.get(statePath)!)).toMatchObject({ journey: start, pinnedRecords: {} });
  const restored = await run('medium');
  expect(restored.images[1]?.source).toEqual(medium.images[1]?.source);

  files.set(statePath, JSON.stringify({ journey: journey('twice', '2015-10-20') }));
  const solid = await run('medium');
  expect(solid.shown?.backgroundImage).toMatchObject({
    image: { format: 'jpeg' }, draws: [new Rect(360, 0, 316, 316)], fills: [{ hex: '#ffffff' }]
  });
  files.set(statePath, JSON.stringify({ journey: journey('ilife', '2020-07-19') }));
  expect((await run('medium')).shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' } });
  files.set(statePath, JSON.stringify({ journey: journey('izna', '2024-11-25') }));
  const izna = await run('medium');
  expect(izna.labels.map(entry => entry.value)).toEqual(['N/a', '第 1 天 · 已暂停']);
  expect(izna.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' }, fills: [{ hex: '#fefad5' }] });
  expect(izna.images).toHaveLength(2);
  expect(izna.images[0]).toMatchObject({ imageSize: { width: 18 }, source: { format: 'png' } });
  expect((await run('small')).images[0].imageSize?.width).toBe(15);
  for (const [group, date, title, pinnedId, pinnedTitle] of [
    ['ive', '2021-12-01', 'ELEVEN', 'ive-love-dive', 'LOVE DIVE'],
    ['aespa', '2020-11-17', 'Black Mamba', 'aespa-supernova', 'Supernova']
  ]) {
    const start = journey(group, date);
    files.set(statePath, JSON.stringify({ journey: start }));
    const debut = await run('small');
    expect(debut.labels.map(entry => entry.value)).toEqual([title, '第 1 天 · 已暂停']);
    expect(debut.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' } });
    expect(debut.images).toHaveLength(2);
    files.set(statePath, JSON.stringify({ journey: start, pinnedRecords: { [group]: pinnedId } }));
    const pinned = await run('medium');
    expect(pinned.labels.map(entry => entry.value)).toEqual([pinnedTitle, '档案记录']);
    expect(pinned.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' } });
    expect(pinned.images).toHaveLength(2);
  }
  files.set(statePath, JSON.stringify({ journey: journey('izna', '2026-09-02') }));
  for (const size of ['small', 'medium'] as const) {
    const patterned = await run(size);
    expect(patterned.images[1]?.source).toMatchObject({ opaque: false, draws: expect.arrayContaining([expect.any(Rect)]) });
    expect(patterned.shown?.backgroundImage).toMatchObject({
      fills: [{ hex: '#c3d9ee' }],
      draws: size === 'small' ? expect.arrayContaining([new Rect(60, 44, 196, 196)]) : [new Rect(360, 0, 316, 316), expect.any(Rect)]
    });
  }
  files.set(statePath, JSON.stringify({ journey: journey('itzy', '2024-01-08') }));
  const bornSmall = (await run('small')).images[1];
  const bornMedium = (await run('medium')).images[1];
  expect(bornSmall.imageSize!.width).toBeLessThanOrEqual(123);
  expect(bornMedium.imageSize!.height).toBeGreaterThan(30);
  for (const [image, count] of [[bornSmall, 10], [bornMedium, 9]] as const) {
    expect(image.source).toMatchObject({
      opaque: false, draws: Array.from({ length: count }, () => expect.any(Rect)),
      image: { image: { format: 'png' } },
    });
  }
  files.set(statePath, JSON.stringify({ journey: journey('twice', '2024-02-23') }));
  const withYouthSmall = await run('small');
  expect(withYouthSmall.images[1]?.tintColor?.hex).toBe('#1b2639');
  const withYouth = await run('medium');
  expect(withYouth.images[1]?.source).toMatchObject({ draws: expect.arrayContaining([expect.any(Rect)]), opaque: false });

  files.set(statePath, JSON.stringify({ journey: journey('twice', '2022-08-26') }));
  const panorama = await run('medium');
  expect(panorama.shown?.backgroundImage).toMatchObject({ draws: [expect.any(Rect)] });
  const square = await run('small');
  expect(square.shown?.backgroundImage).toMatchObject({ draws: expect.arrayContaining([new Rect(60, 44, 196, 196)]) });

  files.set(statePath, JSON.stringify({ journey: journey('blackpink', '2020-08-28') }));
  const iceCream = (await run('medium')).images[1]?.source;
  expect(iceCream).toMatchObject({
    opaque: false, paths: [], fills: [],
    draws: Array.from({ length: 9 }, () => expect.any(Rect)),
    image: { image: { format: 'png' }, opaque: false },
  });

  for (const [group, date] of [['izna', '2026-06-08'], ['twice', '2025-10-10'], ['ilife', '2026-06-08']]) {
    files.set(statePath, JSON.stringify({ journey: journey(group, date) }));
    const styled = await run('medium');
    expect(styled.shown?.backgroundImage).toMatchObject({ image: { format: 'jpeg' } });
    expect(styled.images[1]?.source).toMatchObject({
      opaque: false, paths: [], fills: [],
      draws: Array.from({ length: 9 }, () => expect.any(Rect)),
      image: { image: { format: 'png' } },
    });
  }

  files.set(statePath, JSON.stringify({ journey: journey('twice', '2015-10-21') }));
  const empty = await run('small');
  expect(empty.shown?.backgroundGradient).toBeDefined();
  expect(empty.labels[0]?.value).toBe('今日暂无日程');
  expect((await run('medium')).shown?.backgroundImage).toMatchObject({ format: 'jpeg' });
});
