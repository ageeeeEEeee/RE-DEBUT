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
  type AtlasIndex = { aliases: Record<string, string>; atlases: Record<string, Atlas>; inks: Record<string, string> };
  for (const [manifest, directory] of [['painted-glyphs.json', 'painted'], ['painted-widget-glyphs.json', 'painted-widget']]) {
    const index: AtlasIndex = JSON.parse(readAsset(manifest).toString('utf8'));
    for (const target of Object.values(index.aliases)) assert.ok(index.atlases[target], target);
    for (const { id } of catalog.filter(item => item.artwork)) {
      const atlas = index.atlases[index.aliases[id] ?? id];
      if (!atlas) assert.match(index.inks[id] ?? '', /^#[0-9a-f]{6}$/i, id);
    }
    for (const id of ['izna-handle-with-care', 'izna-set-the-tempo', 'ten', 'ilife-kyawapoppindoo']) {
      assert.equal(readAsset('lettering/' + id + '.woff2').subarray(0, 4).toString(), 'wOF2', id);
      assert.equal(index.atlases[id].em, directory === 'painted' ? 192 : 68, id);
      assert.ok(index.atlases[id].glyphHeight < index.atlases[id].em, id);
    }
    assert.equal(index.atlases['ilife-kyawapoppindoo'].palettes.length, 1);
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

test('Black Mamba uses the original chrome font on the web and its glyph sheet in widgets', () => {
  const id = 'aespa-black-mamba';
  assert.deepEqual(readAsset('color-typefaces/aespa/' + id + '.woff2'), readAsset('lettering/' + id + '.woff2'));
  const web = JSON.parse(readAsset('painted-glyphs.json').toString());
  const widget = JSON.parse(readAsset('painted-widget-glyphs.json').toString());
  assert.equal(web.atlases[id], undefined);
  assert.ok(widget.atlases[id].em >= 96);
  assert.deepEqual(Object.keys(widget.atlases[id].palettes[0]).sort(), glyphCharacters);
});

test('each cover in the lettering survey has an individual reference and measured fit', () => {
  const priorOriginals = new Set(['izna-handle-with-care', 'izna-set-the-tempo', 'ten']);
  const expected = catalog.filter(record => record.artwork && !priorOriginals.has(record.id)).map(record => record.id).sort();
  const regions: Record<string, { region: number[]; inkHint: string }> =
    JSON.parse(readAsset('lettering/reference-regions.json').toString('utf8'));
  const fit: Record<string, { ink: string; width: number; weight: number; tilt: number; grain: number }> =
    JSON.parse(readAsset('lettering/reference-fit.json').toString('utf8'));
  assert.deepEqual(Object.keys(regions).sort(), expected);
  assert.deepEqual(Object.keys(fit).sort(), expected);
  for (const id of expected) {
    const [left, top, right, bottom] = regions[id].region;
    assert.ok(0 <= left && left < right && right <= 100, id);
    assert.ok(0 <= top && top < bottom && bottom <= 100, id);
    assert.match(fit[id].ink, /^#[0-9a-f]{6}$/i, id);
    assert.ok(fit[id].width > 0 && fit[id].grain >= 0, id);
  }
});
