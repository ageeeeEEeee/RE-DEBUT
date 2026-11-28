import type { ImportSaveItem } from '../app/ImportTypes';
import { builtInCatalog, builtInGroups, kinds, showImportedCatalog, type Group, type RecordItem } from '../data/catalog';
import { isDay } from '../domain/timeline';
import { parseState, type Saved } from './state';

type Row = ImportSaveItem & { id: string; groupId: string };
type PortableRow = Omit<ImportSaveItem, 'cover' | 'poster'> & { cover: string; poster: string };
const storeName = 'records';
const fold = (value: string) => value.trim().normalize('NFKC').toLowerCase();
const key = (parts: string[]) => btoa(Array.from(new TextEncoder().encode(JSON.stringify(parts)), b => String.fromCharCode(b)).join(''))
  .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const stringField = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
const validDay = (value: unknown) => isDay(value) && value <= '2099-12-31';
const validColor = (value: unknown) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
const bitmapTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const bitmap = (value: unknown) => value instanceof Blob && value.size > 0 && bitmapTypes.has(value.type);
const urls: string[] = [];
let database: Promise<IDBDatabase> | undefined;

function identifiers(item: ImportSaveItem) {
  const name = fold(item.group);
  const artist = builtInGroups.find(group => fold(group.name) === name);
  const groupId = artist?.id ?? 'user-' + key([name]);
  return { groupId, id: 'local-' + key([groupId, item.date, fold(item.title), item.kind]) };
}

function toRow(item: ImportSaveItem): Row {
  if (!item || !stringField(item.group) || !stringField(item.title) || !validDay(item.date) || !validDay(item.debut) ||
      !kinds.includes(item.kind) || !['solid','texture','preserve'].includes(item.mode) ||
      !validColor(item.color) || !validColor(item.ink) || !bitmap(item.poster) || !bitmap(item.cover)) {
    throw new Error('记录缺少有效的团名、日期、封面或背景，请检查导入内容。');
  }
  if (item.source !== undefined && item.source !== '' && !/^https?:\/\//i.test(item.source)) throw new Error('来源链接须使用 HTTP 或 HTTPS。');
  if (item.description != null && typeof item.description !== 'string') throw new Error('描述格式无效。');
  const { groupId, id } = identifiers(item);
  const existing = builtInCatalog.find(record => record.groupId === groupId && record.date === item.date && fold(record.title) === fold(item.title));
  if (existing) throw new Error('内置档案中已经有「' + existing.title + '」，请移除重复记录。');
  return { group: item.group.trim(), debut: item.debut, title: item.title.trim(), date: item.date, kind: item.kind,
    source: item.source, description: item.description, color: item.color, ink: item.ink, mode: item.mode,
    cover: item.cover, poster: item.poster, groupId, id };
}

function project(rows: Row[], createUrls: boolean) {
  const artists = new Map(builtInGroups.map(group => [group.id, group]));
  const custom: Group[] = [];
  const items: RecordItem[] = [];
  const asset = (blob: Blob) => {
    if (!createUrls) return '';
    const url = URL.createObjectURL(blob);
    urls.push(url);
    return url;
  };
  for (const row of rows) {
    let artist = artists.get(row.groupId);
    if (artist && artist.debut !== row.debut) throw new Error(row.group + ' 的出道日期与已有资料不同。');
    if (!artist) {
      artist = { id: row.groupId, debut: row.debut, name: row.group, region: '个人档案', type: '自建团体', members: [] };
      artists.set(row.groupId, artist);
      custom.push(artist);
    }
    items.push({ id: row.id, groupId: row.groupId, title: row.title, date: row.date, kind: row.kind,
      artwork: asset(row.cover), precision: 'day', region: '个人档案', status: '个人导入', members: [], titleLanguage: '',
      description: row.description ?? '', source: row.source ? { url: row.source, publisher: '用户提供', checkedAt: '' } : undefined,
      importedPoster: { url: asset(row.poster), ink: row.ink, color: row.color, mode: row.mode } });
  }
  return { groups: custom, catalog: items };
}

function open() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('re-debut-imported-catalog', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); database = undefined; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch(error => { database = undefined; throw error; });
  return database;
}

async function readRows(): Promise<Row[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const query = db.transaction(storeName).objectStore(storeName).getAll();
    query.onsuccess = () => resolve(query.result);
    query.onerror = () => reject(query.error);
  });
}

let refresh = 0;
export async function loadImportedCatalog() {
  const version = ++refresh;
  const rows = await readRows();
  if (version !== refresh) return;
  const old = urls.splice(0);
  const data = project(rows, true);
  showImportedCatalog(data.groups, data.catalog);
  for (const url of old) URL.revokeObjectURL(url);
}

export const catalogChangeKey = 're-debut:catalog-revision';

export async function saveImportedRecords(items: ImportSaveItem[]) {
  if (!items.length) throw new Error('请选择至少一条记录。');
  const pending = items.map(toRow);
  if (new Set(pending.map(row => row.id)).size !== pending.length) throw new Error('导入内容中有重复的记录。');
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const query = store.getAll();
    query.onsuccess = () => {
      try {
        const rows = query.result as Row[];
        project([...rows, ...pending], false); // Validate existing and new group dates in the same transaction.
        for (const row of pending) store.put(row);
      } catch (error) { tx.abort(); reject(error); }
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('保存未完成，请检查浏览器可用空间。'));
  });
  await loadImportedCatalog();
  try { localStorage.setItem(catalogChangeKey, String(Date.now()) + Math.random()); } catch { /* Catalog is committed to IndexedDB. */ }
  return pending[0].groupId;
}

function encode(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function exportBackup(saved: Saved) {
  const rows = await readRows();
  const importedCatalog = await Promise.all(rows.map(async row => ({
    group: row.group, debut: row.debut, title: row.title, date: row.date, kind: row.kind, mode: row.mode, color: row.color,
    ink: row.ink, description: row.description, source: row.source, cover: await encode(row.cover), poster: await encode(row.poster)
  })));
  return importedCatalog.length ? { ...saved, importedCatalog } : saved;
}

function decode(uri: string) {
  const match = typeof uri === 'string' && /^data:(image\/(?:png|jpeg|webp));base64,/.exec(uri);
  if (!match) throw new Error('备份中的图片无效。');
  const bytes = Uint8Array.from(atob(uri.slice(match[0].length)), character => character.charCodeAt(0));
  return new Blob([bytes], { type: match[1] });
}

export async function prepareBackup(serialized: string) {
  const { importedCatalog, ...state } = JSON.parse(serialized);
  if (importedCatalog === undefined) return { saved: parseState(JSON.stringify(state)), rows: [] };
  if (!Array.isArray(importedCatalog)) throw new Error('备份中的自建档案格式无效。');
  const rows = importedCatalog.map((row: PortableRow) => toRow({ ...row, poster: decode(row.poster), cover: decode(row.cover) }));
  const all = [...await readRows(), ...rows];
  const next = project(all, false);
  const context = { groups: [...builtInGroups, ...next.groups], catalog: [...builtInCatalog, ...next.catalog].sort((a,b) => a.date.localeCompare(b.date)) };
  return { saved: parseState(JSON.stringify(state), context), rows };
}
