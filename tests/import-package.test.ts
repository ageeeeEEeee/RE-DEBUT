import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { csvRows, parseManifest, readImportFiles, templateCSV } from '../src/app/ImportManifest.ts';
import { templateZip, readImportZip } from '../src/app/ImportZip.ts';

const enc = new TextEncoder();
test('CSV preserves quoted titles and validates dates, duplicated metadata and missing columns', () => {
  assert.deepEqual(csvRows('a,b\r\n"A,\r\n""B""",x')[1], { line: 2, values: ['A,\n"B"', 'x'] });
  assert.equal(parseManifest(templateCSV).length, 4);
  assert.throws(() => parseManifest(templateCSV.replace('2025-07-12', '2025-02-29')), /有效日期/);
  assert.throws(() => parseManifest(templateCSV + templateCSV.split('\r\n')[1]), /重复/);
  assert.throws(() => parseManifest(templateCSV.replace('图片文件名', '团名')), /表头/);
  assert.throws(() => parseManifest(templateCSV.replace('2025-06-01,Parallel', '2026-06-01,Parallel')), /出道日期不一致/);
});
test('reads stored bundles, resolves CSV-relative folders, rejects missing or ambiguous artwork', async () => {
  const files = [{ name: 'archive/records.csv', data: enc.encode(templateCSV) }, ...['first-light', 'parallel', 'ink-study', 'blue-hour']
    .map(name => ({ name: 'archive/images/' + name + '.png', data: enc.encode(name) }))];
  const records = await readImportFiles(templateZip(files));
  assert.equal(new TextDecoder().decode(await records[1].image.read()), 'parallel');
  await assert.rejects(readImportFiles(templateZip(files.slice(0,-1))), /找不到图片/);
  const bare = new Blob([templateCSV.replaceAll('images/', '')]);
  await assert.rejects(readImportFiles(templateZip([...files, { ...files[1], name: 'more/first-light.png' }]), bare), /同名图片/);
  await assert.rejects(readImportZip(templateZip([{ name: '../cover.png', data: enc.encode('x') }])), /路径无效/);
  await assert.rejects(readImportZip(new Blob(['broken'])), /不完整/);
});
test('decodes deflated entry and detects a corrupt CRC', async () => {
  const name = '封面.png', input = enc.encode('archive'.repeat(90));
  const stored = new Uint8Array(await templateZip([{ name, data: input }]).arrayBuffer());
  const start = 30 + enc.encode(name).length, packed = deflateRawSync(input);
  const directory = stored.slice(start + input.length), local = stored.slice(0,start);
  const header = new DataView(local.buffer), central = new DataView(directory.buffer);
  header.setUint16(8,8,true); header.setUint32(18,packed.length,true);
  central.setUint16(10,8,true); central.setUint32(20,packed.length,true);
  central.setUint32(directory.length - 6,start + packed.length,true);
  const read = async () => (await readImportZip(new Blob([local, new Uint8Array(packed), directory])))[0].read();
  assert.deepEqual(await read(),input);
  central.setUint32(16,0,true); await assert.rejects(read(), /校验失败/);
});
