import typeSource from './theme.css?raw';
import courgetteUrl from '../assets/fonts/courgette-latin.woff2?url';
import huangyouUrl from '../assets/fonts/huangyou-headings.woff2?url';

export const themes = [
  { id: 'round', name: '圆润手记', summary: '黄油体标题，圆润的笔画搭配宽松的作品卡片。' },
  { id: 'system', name: '清透黑体', summary: '系统黑体标题，字重鲜明，留白适中。' },
  { id: 'serif', name: '杂志宋体', summary: '宋体标题，正文稍大，段落与作品之间留白更宽。' },
  { id: 'compact', name: '紧凑索引', summary: '系统黑体标题稍小，作品排列更紧凑。' }
] as const;

export type ThemeId = typeof themes[number]['id'];
export const themeKey = 're-debut:typography:v1';

export function normalizeTheme(value: string | null): ThemeId {
  return themes.find(theme => theme.id === value)?.id ?? 'system';
}

export function readTheme(): ThemeId {
  try { return normalizeTheme(localStorage.getItem(themeKey)); }
  catch { return 'system'; }
}

const fontFiles = [
  { asset: '../assets/fonts/courgette-latin.woff2', url: courgetteUrl, license: 'courgette-OFL.txt' },
  { asset: '../assets/fonts/huangyou-headings.woff2', url: huangyouUrl, license: 'huangyou-OFL.txt' }
];

async function checkedFetch(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('文件未加载');
  return response;
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function portableCss(id: ThemeId) {
  // Embed both licensed subsets so all four presets work when the file is moved.
  const assets = await Promise.all(fontFiles.map(async file => {
    const [font, license] = await Promise.all([
      checkedFetch(file.url),
      checkedFetch(import.meta.env.BASE_URL + 'licenses/' + file.license)
    ]);
    const bytes = await font.arrayBuffer();
    if (new DataView(bytes).getUint32(0) !== 0x774f4632) throw new Error('字体文件无效');
    const text = await license.text();
    if (!text.includes('SIL OPEN FONT LICENSE')) throw new Error('字体授权未加载');
    return { path: file.asset, data: await dataUrl(new Blob([bytes], { type: 'font/woff2' })), license: text };
  }));
  const selector = '[data-type-theme="' + id + '"]';
  let css = id === 'system' ? typeSource : typeSource.replace(selector + ' {', ':root, ' + selector + ' {');
  for (const asset of assets) css = css.replace(asset.path, asset.data);
  return '/* RE:DEBUT · ' + id + ' */\n' +
    assets.map(asset => '/*\n' + asset.license.trim() + '\n*/').join('\n') + '\n\n' + css;
}

function designNotes(id: ThemeId) {
  const theme = themes.find(option => option.id === id)!;
  const sample = document.querySelector('[data-type-theme="' + id + '"]') ?? document.documentElement;
  const computed = getComputedStyle(sample);
  const token = (name: string) => computed.getPropertyValue('--' + name).trim();
  return [
    '# RE:DEBUT · ' + theme.name, '', theme.summary, '',
    '## 网页字体规范', '',
    '| 用途 | 字体 | 字号 | 字重 | 行高 |',
    '| --- | --- | --- | --- | --- |',
    '| 中文主标题 | ' + token('heading-font') + ' | ' + token('type-title-size') + ' | ' + token('heading-weight') + ' | ' + token('type-heading-leading') + ' |',
    '| 中文小标题 | 同主标题 | ' + token('type-section-size') + ' | ' + token('heading-weight') + ' | ' + token('type-heading-leading') + ' |',
    '| 中文正文 | ' + token('body-font') + ' | ' + token('type-body-size') + ' | 400 | ' + token('type-body-leading') + ' |',
    '| 英文作品名 | Courgette | 列表 1.19–1.42rem，详情 2.2–4.15rem | 400 | 列表 1.36，详情 1.22 |',
    '', '## 间距与混排', '',
    '- 作品卡片上下内边距为 ' + token('record-padding') + '，卡片间距为 ' + token('record-gap') + '。章节上边距为 ' + token('section-gap') + '。',
    '- 导航和字段标签使用系统字体。日期使用等宽数字，年份、月份和日期在同一行。',
    '- 中文横排使用全角标点和严格的行首行尾禁则。英文作品名保留官方大小写与标点，成员姓名按整名换行。',
    '- 圆润方案的黄油体仅收录项目中文标题用字，新增字形可由系统字体回退。宋体方案优先采用设备上的宋体。其他文字按系统字体栈回退。',
    '', '## 应用', '',
    '网页引用导出的 theme.css 即可使用此方案。一级和二级标题、段落、日期、.record 与 .record-title 使用相应的字体与间距。网页设计保留淡紫和薄荷底色、磨砂导航与官方专辑封面。',
    '', '字体的 SIL Open Font License 1.1 授权已嵌入导出的 CSS。', ''
  ].join('\n');
}

export async function exportTheme(id: ThemeId, format: 'css' | 'md') {
  const css = format === 'css';
  const content = css ? await portableCss(id) : designNotes(id);
  const url = URL.createObjectURL(new Blob([content], { type: css ? 'text/css;charset=utf-8' : 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = css ? 'theme.css' : 'design.md';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
