// Read the central directory first so a large image batch can be decoded one entry at a time.
const MAX_BYTES = 160 * 1024 * 1024;
const MAX_ENTRY = 24 * 1024 * 1024;
const encoder = new TextEncoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n & 1 ? 0xedb88320 : 0) ^ (n >>> 1);
  return n >>> 0;
});
function crc32(bytes: Uint8Array) {
  let sum = 0xffffffff;
  for (const byte of bytes) sum = crcTable[(sum ^ byte) & 255] ^ (sum >>> 8);
  return (sum ^ 0xffffffff) >>> 0;
}
export function normalPath(path: string) {
  const name = path.trim().replaceAll('\\', '/').replace(/^(\.\/)+/, '').normalize('NFC');
  if (!name || /^\/|^[a-z]:/i.test(name) || Array.from(name).some(c => c.charCodeAt(0) < 32) || name.split('/').includes('..')) {
    throw Error('文件路径无效：' + path);
  }
  return name;
}
function decodeName(bytes: Uint8Array, utf8: boolean) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch {
    if (utf8) throw Error('ZIP 文件名的 UTF-8 编码有误。');
    return new TextDecoder('gb18030').decode(bytes);
  }
}
export type ZipEntry = { name: string; read: () => Promise<Uint8Array<ArrayBuffer>> };
export async function readImportZip(file: Blob): Promise<ZipEntry[]> {
  if (file.size > MAX_BYTES) throw Error('ZIP 超过 160 MB，请分批导入。');
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const u16 = (n: number) => view.getUint16(n, true);
  const u32 = (n: number) => view.getUint32(n, true);
  const broken = () => Error('ZIP 目录不完整，请重新压缩后再试。');
  let end = bytes.length - 22;
  for (; end >= Math.max(0, bytes.length - 65557); end--) {
    if (u32(end) === 0x06054b50 && end + 22 + u16(end + 20) === bytes.length) break;
  }
  if (end < Math.max(0, bytes.length - 65557)) throw broken();
  if (u16(end + 4) || u16(end + 6) || u16(end + 8) !== u16(end + 10)) throw Error('请使用单个标准 ZIP 文件。');
  const count = u16(end + 10);
  if (count > 2048) throw Error('ZIP 中文件数量过多，请分批导入。');
  const central = u32(end + 16);
  const centralEnd = central + u32(end + 12);
  if (centralEnd > end) throw broken();
  let pos = central;
  let total = 0;
  const entries: ZipEntry[] = [];
  const names = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (pos + 46 > centralEnd || u32(pos) !== 0x02014b50) throw broken();
    const flags = u16(pos + 8), method = u16(pos + 10), checksum = u32(pos + 16);
    const packed = u32(pos + 20), size = u32(pos + 24), nameLen = u16(pos + 28), local = u32(pos + 42);
    const start = pos + 46;
    pos = start + nameLen + u16(pos + 30) + u16(pos + 32);
    if (pos > centralEnd) throw broken();
    const name = normalPath(decodeName(bytes.subarray(start, start + nameLen), Boolean(flags & 2048)));
    if (name.endsWith('/') || name.split('/').some(part => part.startsWith('.'))
      || name.startsWith('__MACOSX/') || !/\.(csv|png|jpe?g)$/i.test(name)) continue;
    if (names.has(name)) throw Error('ZIP 内文件名重复：' + name);
    names.add(name);
    if (flags & 1 || (method !== 0 && method !== 8)) throw Error('请使用无密码的标准 ZIP 压缩：' + name);
    total += size;
    if (size > MAX_ENTRY || total > MAX_BYTES) throw Error('解压后单个文件需在 24 MB 以内，整批需在 160 MB 以内。');
    if (local + 30 > central || u32(local) !== 0x04034b50 || u16(local + 8) !== method) throw broken();
    const body = local + 30 + u16(local + 26) + u16(local + 28);
    if (body + packed > central) throw broken();
    entries.push({ name, async read() {
      let data: Uint8Array<ArrayBuffer>;
      if (method === 0) data = bytes.subarray(body, body + packed);
      else {
        const stream = new Blob([bytes.subarray(body, body + packed)]).stream()
          .pipeThrough(new DecompressionStream('deflate-raw'));
        const reader = stream.getReader();
        data = new Uint8Array(size);
        let written = 0;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (written + value.length > size) { await reader.cancel(); throw broken(); }
          data.set(value, written);
          written += value.length;
        }
        if (written !== size) throw broken();
      }
      if (data.length !== size || crc32(data) !== checksum) throw Error('文件校验失败：' + name);
      return data;
    } });
  }
  return entries;
}

// The editable template only contains two small files and can use the stored ZIP method.
export function templateZip(files: { name: string; data: Uint8Array<ArrayBuffer> }[]): Blob {
  const bodies: BlobPart[] = [], directory: BlobPart[] = [];
  let offset = 0, centralSize = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const local = new Uint8Array(30 + name.length), central = new Uint8Array(46 + name.length);
    const l = new DataView(local.buffer), c = new DataView(central.buffer);
    l.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true);
    l.setUint16(4, 20, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
    l.setUint16(6, 2048, true); c.setUint16(8, 2048, true);
    const crc = crc32(file.data);
    l.setUint32(14, crc, true); c.setUint32(16, crc, true);
    for (const at of [18, 22]) l.setUint32(at, file.data.length, true);
    for (const at of [20, 24]) c.setUint32(at, file.data.length, true);
    l.setUint16(26, name.length, true); c.setUint16(28, name.length, true);
    c.setUint32(42, offset, true);
    local.set(name, 30); central.set(name, 46);
    bodies.push(local, file.data); directory.push(central);
    offset += local.length + file.data.length;
    centralSize += central.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
  return new Blob([...bodies, ...directory, end], { type: 'application/zip' });
}
