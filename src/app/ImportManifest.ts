import { isDay } from '../domain/timeline.ts';
import { normalPath, readImportZip } from './ImportZip.ts';
import type { ImportMetadata } from './ImportTypes.ts';

const fields = {
  group: ['团名', '组合名', 'group', 'group_name'], debut: ['出道日期', 'debut', 'debut_date'],
  title: ['作品/活动名', '作品名', '活动名', '标题', 'title'], date: ['事件日期', '日期', 'date', 'event_date'],
  kind: ['类型', 'kind', 'type'], filename: ['图片文件名', '图片', 'filename', 'image', 'image_filename']
};
const keys = Object.keys(fields) as (keyof typeof fields)[];
export const templateCSV = '\uFEFF' + keys.map(key => fields[key][0]).join(',') + '\r\n' + [
  '示例组合,2025-06-01,First Light,2025-06-01,专辑,images/first-light.png',
  '示例组合,2025-06-01,Parallel,2025-07-12,单曲,images/parallel.png',
  '示例组合,2025-06-01,Ink Study,2025-08-18,专辑,images/ink-study.png',
  '示例组合,2025-06-01,Blue Hour,2025-09-20,活动,images/blue-hour.png'
].join('\r\n') + '\r\n';
export function csvRows(text: string) {
  const rows: { line: number; values: string[] }[] = [];
  let row: string[] = [], value = '', quoted = false, afterQuote = false, line = 1, start = 1;
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const finishRow = () => {
    row.push(value.trim());
    if (row.some(Boolean)) rows.push({ line: start, values: row });
    row = []; value = ''; afterQuote = false; start = line + 1;
  };
  for (let p = 0; p < text.length; p++) {
    const ch = text[p];
    if (quoted) {
      if (ch === '"' && text[p + 1] === '"') { value += '"'; p++; }
      else if (ch === '"') { quoted = false; afterQuote = true; }
      else { value += ch; if (ch === '\n') line++; }
    } else if (ch === ',') { row.push(value.trim()); value = ''; afterQuote = false; }
    else if (ch === '\n') { finishRow(); line++; }
    else if (ch === '"' && !value && !afterQuote) quoted = true;
    else if (afterQuote && ch === ' ') continue;
    else if (afterQuote || ch === '"') throw Error('CSV 第 ' + line + ' 行的双引号格式有误。');
    else value += ch;
  }
  if (quoted) throw Error('CSV 第 ' + start + ' 行的引号未闭合。');
  finishRow();
  return rows;
}
export function parseManifest(text: string): { meta: ImportMetadata; line: number }[] {
  const [head, ...rows] = csvRows(text);
  if (!head || !rows.length) throw Error('CSV 至少需要表头和一条记录。');
  if (rows.length > 300) throw Error('请将超过 300 条的记录拆分为多个 ZIP。');
  const headers = head.values.map(value => value.toLowerCase());
  const indices = keys.map(key => {
    const matching = headers.map((header, i) => fields[key].includes(header) ? i : -1).filter(i => i >= 0);
    if (matching.length !== 1) throw Error('CSV 表头应包含一列「' + fields[key][0] + '」。');
    return matching[0];
  });
  const debuts = new Map<string, string>();
  const seen = new Set<string>();
  return rows.map(({ line, values }) => {
    const error = (message: string) => Error('CSV 第 ' + line + ' 行：' + message);
    if (values.length !== headers.length) throw error('列数与表头不符，含逗号的内容请用双引号括起。');
    const meta = Object.fromEntries(keys.map((key, i) => [key, values[indices[i]]])) as ImportMetadata;
    for (const key of keys) if (!meta[key]) throw error('缺少' + fields[key][0] + '。');
    if (!isDay(meta.debut) || !isDay(meta.date)) throw error('请填写有效日期，格式为 YYYY-MM-DD。');
    if (!['专辑', '单曲', '影像', '活动'].includes(meta.kind)) throw error('类型请填写专辑、单曲、影像或活动。');
    meta.filename = normalPath(meta.filename);
    if (!/\.(jpe?g|png)$/i.test(meta.filename)) throw error('图片需为 JPG 或 PNG。');
    const groupKey = meta.group.toLowerCase().normalize('NFC');
    if (debuts.has(groupKey) && debuts.get(groupKey) !== meta.debut) throw error('同一团名的出道日期不一致。');
    debuts.set(groupKey, meta.debut);
    const identity = JSON.stringify([groupKey, meta.date, meta.kind, meta.title.toLowerCase().normalize('NFC')]);
    if (seen.has(identity)) throw error('同一团体的作品、日期和类型重复。');
    seen.add(identity);
    return { meta, line };
  });
}
function decodeCsv(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('gb18030').decode(bytes); }
}
export async function readImportFiles(zip: Blob, separateCsv?: Blob) {
  const entries = await readImportZip(zip);
  const manifests = entries.filter(entry => /\.csv$/i.test(entry.name));
  if (!separateCsv && manifests.length !== 1) throw Error('ZIP 内需要一份 CSV；也可以单独选择 CSV。');
  const bytes = separateCsv ? new Uint8Array(await separateCsv.arrayBuffer()) : await manifests[0].read();
  if (bytes.length > 1024 * 1024) throw Error('CSV 超过 1 MB，请分批导入。');
  const rows = parseManifest(decodeCsv(bytes));
  const folder = separateCsv ? '' : manifests[0].name.replace(/[^/]*$/, '');
  return rows.map(({ meta, line }) => {
    let image = entries.find(entry => entry.name === folder + meta.filename) ?? entries.find(entry => entry.name === meta.filename);
    if (!image && !meta.filename.includes('/')) {
      const options = entries.filter(entry => entry.name.split('/').at(-1) === meta.filename);
      if (options.length > 1) throw Error('CSV 第 ' + line + ' 行有同名图片，请填写完整相对路径。');
      image = options[0];
    }
    if (!image) throw Error('CSV 第 ' + line + ' 行找不到图片：' + meta.filename);
    return { meta, image };
  });
}
