
/* global Color, DrawContext, Path, Point, Rect, Size */
import faces from '../assets/fonts/cover-dates/widget-outlines.json';
import painted from '../assets/fonts/cover-dates/painted-widget-glyphs.json';
import contrast from '../assets/fonts/cover-dates/widget-date-contrast.json';
import { localImage } from './resources.mjs';

const images = import.meta.glob('../assets/fonts/cover-dates/painted-widget/*.png', {
  eager: true, import: 'default', query: '?inline',
});

import flatAtlases from '../assets/fonts/cover-dates/flat-widget-glyphs.json';
const flatImages = import.meta.glob('../assets/fonts/cover-dates/flat-widget/*.png', {
  eager: true, import: 'default', query: '?inline',
});

const shadowFaces = import.meta.glob('../assets/fonts/cover-dates/widget-contrast/*.png', {
  eager: true, import: 'default', query: '?inline',
});

const coordinateDigits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function drawGlyph(path, commands, left, baseline, scale) {
  let index = 0;
  function coordinate() {
    const hi = coordinateDigits.indexOf(commands[index++]);
    const lo = coordinateDigits.indexOf(commands[index++]);
    return (hi * 64 + lo - 512) * 4;
  }
  function point() {
    return new Point((left + coordinate()) * scale, (baseline - coordinate()) * scale);
  }
  while (index < commands.length) {
    switch (commands[index++]) {
      case 'm': path.move(point()); break;
      case 'l': path.addLine(point()); break;
      case 'q': path.addQuadCurve(point(), point()); break;
      case 'z': path.closeSubpath(); break;
      default: throw new Error('Invalid cover date outline');
    }
  }
}

function cropColoredGlyph(atlas, texture, char, alternate) {
  const [x, y, width] = (atlas.palettes[alternate ? 1 : 0] ?? atlas.palettes[0])[char];
  const crop = new DrawContext();
  crop.opaque = false;
  const density = Math.max(1, Math.round(texture.size.width / atlas.width));
  crop.size = new Size(width * density, atlas.glyphHeight * density);
  crop.drawImageInRect(texture, new Rect(-x * density, -y * density, atlas.width * density, atlas.height * density));
  return crop.getImage();
}

export function coverDateImage(id, date, layout, wide, ink, hasCover = false) {
  const face = faces[id];
  if (!face) return;
  const [top, bottom, glyphs] = face;
  const profile = painted.aliases[id] ?? id;
  const atlas = painted.atlases[profile] ?? flatAtlases[id];
  const asset = images['../assets/fonts/cover-dates/painted-widget/' + profile + '.png']
    ?? flatImages['../assets/fonts/cover-dates/flat-widget/' + id + '.png'];
  const custom = globalThis.REDEBUT_SLEEVE_REVIEW?.[id];
  const variant = wide ? 'medium' : 'small-' + (custom?.fill ?? 'material') + '-' + (custom?.align ?? 'right');
  const treatment = hasCover ? contrast[id]?.[variant] : undefined;
  const corrected = treatment?.finish && shadowFaces['../assets/fonts/cover-dates/widget-contrast/' + treatment.finish + '.png'];
  const texture = atlas && (localImage(corrected) || localImage(asset));
  const atlasScale = texture ? 1000 / atlas.em : 1;
  const glyphHeight = texture ? atlas.glyphHeight * atlasScale : top - bottom;
  const cropped = new Map();
  const singleLine = !wide || layout === 'inline';
  const labels = singleLine ? [date] : [date.slice(0, 4), date.slice(5)];
  const lines = labels.map((label, index) => {
    const size = !singleLine && layout === 'caption' && index === 0 ? .75 : !singleLine && layout === 'trailing' && index === 1 ? .84 : 1;
    const offset = layout === 'staggered' && index === 1 ? 180 : 0;
    const glyphsInLabel = Array.from(label, (char, position) => {
      const alternate = texture && atlas.palettes.length > 1 && (index > 0 || (singleLine && position >= 5));
      const advance = texture ? (atlas.advances?.[char] ?? atlas.palettes[alternate ? 1 : 0][char][2]) * atlasScale : glyphs[char][0];
      return { char, alternate, advance };
    });
    const width = glyphsInLabel.reduce((sum, { advance }) => sum + advance * size, 0);
    return { size, offset, width, glyphs: glyphsInLabel };
  });

  const gap = 60;
  // Slanted first and last digits can extend beyond the font's logical advance.
  const leftPad = texture && atlas.bearings ? Math.max(0, ...lines.map(l => -atlas.bearings[l.glyphs[0].char] * atlasScale * l.size)) : 0;
  const rightPad = texture && atlas.advances ? Math.max(0, ...lines.map(l => {
    const char = l.glyphs.at(-1).char;
    return (atlas.bearings[char] + atlas.palettes[0][char][2] - atlas.advances[char]) * atlasScale * l.size;
  })) : 0;
  const width = Math.max(...lines.map(line => line.width + line.offset));
  const height = lines.reduce((sum, line) => sum + glyphHeight * line.size, 0) + (lines.length - 1) * gap;
  const canvasWidth = width + leftPad + rightPad;
  const points = Math.min((wide ? 133 : 123) / canvasWidth, (wide ? 70 : 17) / height);
  const density = 3;
  const pixelScale = points * density;
  const context = new DrawContext();
  context.opaque = false;
  context.size = new Size(Math.ceil(canvasWidth * pixelScale), Math.ceil(height * pixelScale));

  context.setFillColor(new Color((hasCover && painted.inks[id]) || ink));
  let y = 0;
  for (const { size, offset, width: lineWidth, glyphs: lineGlyphs } of lines) {
    let x = offset;
    if (layout === 'trailing') x = width - lineWidth;
    if (layout === 'centered') x = (width - lineWidth) / 2;
    x += leftPad;
    const baseline = y + top * size;
    for (const { char, advance, alternate } of lineGlyphs) {
      if (texture) {
        const key = char + (alternate ? 'alternate' : '');
        if (!cropped.has(key)) cropped.set(key, cropColoredGlyph(atlas, texture, char, alternate));
        context.drawImageInRect(cropped.get(key), new Rect(
          (x + (atlas.bearings?.[char] ?? 0) * atlasScale * size) * pixelScale, y * pixelScale,
          atlas.palettes[alternate ? 1 : 0][char][2] * atlasScale * size * pixelScale, glyphHeight * size * pixelScale,
        ));
      } else {
        const path = new Path();
        drawGlyph(path, glyphs[char][1], x / size, baseline / size, pixelScale * size);
        context.addPath(path);
        context.fillPath();
      }
      x += advance * size;
    }
    y += glyphHeight * size + gap;
  }
  return { image: context.getImage(), size: new Size(canvasWidth * points, height * points), ink: treatment?.ink };
}
