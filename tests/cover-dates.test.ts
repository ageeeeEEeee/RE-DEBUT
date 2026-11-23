import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/data/catalog.ts';

const library = new URL('../src/assets/fonts/cover-dates/', import.meta.url);
const readAsset = (path: string) => readFileSync(new URL(path, library));
const glyphCharacters = [...'0123456789.'].sort();

test('each illustrated catalog record has one cover transcription, numeric font, specimen and widget outline set', () => {
  const profiles: Record<string, { group: string; title: string; coverText: string | null; motif?: string }> =
    JSON.parse(readAsset('covers.json').toString('utf8'));
  const outlines: Record<string, [number, number, Record<string, [number, string]>]> =
    JSON.parse(readAsset('widget-outlines.json').toString('utf8'));
  const records = catalog.filter(item => item.artwork);
  assert.deepEqual(Object.keys(profiles).sort(), records.map(item => item.id).sort());
  assert.deepEqual(Object.keys(outlines).sort(), Object.keys(profiles).sort());

  for (const record of records) {
    const profile = profiles[record.id];
    assert.equal(profile.group, record.groupId);
    assert.equal(profile.title, record.title);
    assert.ok(profile.coverText?.trim() || profile.motif?.trim(), record.id);
    const relative = profile.group + '/' + record.id;
    assert.equal(readAsset('typefaces/' + relative + '.woff2').subarray(0, 4).toString(), 'wOF2', record.id);
    assert.equal(readAsset('color-typefaces/' + relative + '.woff2').subarray(0, 4).toString(), 'wOF2', record.id);
    assert.equal(readAsset('specimens/' + relative + '.png').subarray(1, 4).toString(), 'PNG', record.id);
    const [top, bottom, glyphs] = outlines[record.id];
    assert.ok(top > bottom, record.id);
    assert.deepEqual(Object.keys(glyphs).sort(), glyphCharacters, record.id);
    for (const [advance, commands] of Object.values(glyphs)) {
      assert.ok(advance > 0, record.id);
      assert.match(commands, /^m[\w-]+z$/, record.id);
    }
  }
});

test('all layered finishes have valid matching glyph sheets for web and widget', () => {
  type Atlas = { em: number; width: number; height: number; glyphHeight: number; shadow?: string; palettes: Record<string, number[]>[] };
  type AtlasIndex = { aliases: Record<string, string>; atlases: Record<string, Atlas> };
  for (const [manifest, directory] of [['painted-glyphs.json', 'painted'], ['painted-widget-glyphs.json', 'painted-widget']]) {
    const index: AtlasIndex = JSON.parse(readAsset(manifest).toString('utf8'));
    for (const target of Object.values(index.aliases)) assert.ok(index.atlases[target], target);
    for (const id of ['izna-handle-with-care', 'izna-set-the-tempo', 'ten']) {
      assert.equal(readAsset('lettering/' + id + '.woff2').subarray(0, 4).toString(), 'wOF2', id);
      assert.equal(index.atlases[id].em, directory === 'painted' ? 192 : 68, id);
      assert.ok(index.atlases[id].glyphHeight < index.atlases[id].em, id);
    }
    if (directory === 'painted') {
      assert.match(index.atlases['izna-handle-with-care'].shadow ?? '', /^#[0-9a-f]{8}$/i);
      assert.equal(index.atlases.ten.shadow, undefined);
    }
    for (const [id, atlas] of Object.entries(index.atlases)) {
      const image = readAsset(directory + '/' + id + '.png');
      assert.equal(image.readUInt32BE(16), atlas.width, id);
      assert.equal(image.readUInt32BE(20), atlas.height, id);
      for (const palette of atlas.palettes) {
        assert.deepEqual(Object.keys(palette).sort(), glyphCharacters, id);
        for (const [x, y, width] of Object.values(palette)) {
          assert.ok(x > 0 && width > 0 && x + width < atlas.width, id);
          assert.ok(y > 0 && y + atlas.glyphHeight < atlas.height, id);
        }
      }
    }
  }
});
