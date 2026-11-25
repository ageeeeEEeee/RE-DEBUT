// Run after rebuilding the website's cover typefaces. Rasterize the exact web
// WOFF2 for Scriptable, retaining side bearings and fractional advances.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

const root = resolve('src/assets/fonts/cover-dates');
const readJson = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
const covers = await readJson('covers.json');
const painted = await readJson('painted-widget-glyphs.json');
const output = resolve(root, 'flat-widget');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
try {
  const page = await browser.newPage();
  const manifest = {};
  for (const [id, { group }] of Object.entries(covers)) {
    if (painted.atlases[painted.aliases[id] ?? id]) continue;
    const font = await readFile(resolve(root, 'color-typefaces', group, id + '.woff2'));
    const { png, atlas } = await page.evaluate(async ({ font, id, ink }) => {
      const family = 'cover-' + id;
      const face = new FontFace(family, 'url(data:font/woff2;base64,' + font + ')');
      document.fonts.add(await face.load());
      const em = 96;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const style = em + 'px ' + family;
      ctx.font = style;
      const chars = Array.from('0123456789.');
      const metrics = chars.map(char => ctx.measureText(char));
      const ascent = Math.ceil(Math.max(...metrics.map(m => m.actualBoundingBoxAscent))) + 1;
      const glyphHeight = ascent + Math.ceil(Math.max(...metrics.map(m => m.actualBoundingBoxDescent))) + 1;
      const cells = metrics.map(m => {
        const bearing = Math.floor(-m.actualBoundingBoxLeft) - 1;
        return { bearing, width: Math.ceil(m.actualBoundingBoxRight) - bearing + 1, advance: m.width };
      });
      const column = Math.max(...cells.map(c => c.width)) + 2;
      canvas.width = 4 * column;
      canvas.height = 3 * (glyphHeight + 2);
      ctx.font = style;
      ctx.fillStyle = ink;
      const palette = {}, advances = {}, bearings = {};
      chars.forEach((char, i) => {
        const x = (i % 4) * column + 1, y = Math.floor(i / 4) * (glyphHeight + 2) + 1;
        const { bearing, width, advance } = cells[i];
        ctx.fillText(char, x - bearing, y + ascent);
        palette[char] = [x, y, width];
        advances[char] = advance;
        bearings[char] = bearing;
      });
      document.fonts.delete(face);
      return { png: canvas.toDataURL().split(',')[1], atlas: { em, width: canvas.width, height: canvas.height, glyphHeight, palettes: [palette], advances, bearings } };
    }, { font: font.toString('base64'), id, ink: painted.inks[id] ?? '#222222' });
    await writeFile(resolve(output, id + '.png'), Buffer.from(png, 'base64'));
    manifest[id] = atlas;
  }
  await writeFile(resolve(root, 'flat-widget-glyphs.json'), JSON.stringify(manifest) + '\n');
  console.log('Rendered', Object.keys(manifest).length, 'web faces.');
} finally {
  await browser.close();
}
