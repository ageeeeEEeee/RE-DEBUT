
/* global Color, Data, DrawContext, Image, Path, Point, Rect, Size */
import faces from '../assets/fonts/cover-dates/widget-outlines.json';
import painted from '../assets/fonts/cover-dates/painted-widget-glyphs.json';

const images = import.meta.glob('../assets/fonts/cover-dates/painted-widget/*.png', {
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
  crop.size = new Size(width, atlas.glyphHeight);
  crop.drawImageInRect(texture, new Rect(-x, -y, atlas.width, atlas.height));
  return crop.getImage();
}

export function coverDateImage(id, date, layout, wide, ink, hasCover = false) {
  const face = faces[id];
  if (!face) return;
  const [top, bottom, glyphs] = face;
  const profile = painted.aliases[id] ?? id;
  const atlas = painted.atlases[profile];
  const asset = images['../assets/fonts/cover-dates/painted-widget/' + profile + '.png'];
  const texture = atlas && asset && Image.fromData(Data.fromBase64String(asset.split(',')[1]));
  const atlasScale = texture ? 1000 / atlas.em : 1;
  const glyphHeight = texture ? atlas.glyphHeight * atlasScale : top - bottom;
  const cropped = new Map();
  const singleLine = !wide || layout === 'inline';
  const labels = singleLine ? [date] : [date.slice(0, 4), date.slice(5)];
  const lines = labels.map((label, index) => {
    const size = layout === 'caption' && index === 0 ? .68 : layout === 'trailing' && index === 1 ? .76 : 1;
    const offset = layout === 'staggered' && index === 1 ? 175 : 0;
    const glyphsInLabel = Array.from(label, (char, position) => {
      const alternate = texture && atlas.palettes.length > 1 && (index > 0 || (singleLine && position >= 5));
      const advance = texture ? atlas.palettes[alternate ? 1 : 0][char][2] * atlasScale : glyphs[char][0];
      return { char, alternate, advance };
    });
    const width = glyphsInLabel.reduce((sum, { advance }) => sum + advance * size, 0);
    return { size, offset, width, glyphs: glyphsInLabel };
  });

  const gap = texture ? 25 : 75;
  const width = Math.max(...lines.map(line => line.width + line.offset));
  const height = lines.reduce((sum, line) => sum + glyphHeight * line.size, 0) + (lines.length - 1) * gap;
  const points = Math.min((wide ? 160 : 123) / width, (wide ? 30 : 17) / height);
  const density = 3;
  const pixelScale = points * density;
  const context = new DrawContext();
  context.opaque = false;
  context.size = new Size(Math.ceil(width * pixelScale), Math.ceil(height * pixelScale));

  context.setFillColor(new Color((hasCover && painted.inks[id]) || ink));
  let y = 0;
  for (const { size, offset, width: lineWidth, glyphs: lineGlyphs } of lines) {
    let x = offset;
    if (layout === 'trailing') x = width - lineWidth;
    if (layout === 'centered') x = (width - lineWidth) / 2;
    const baseline = y + top * size;
    for (const { char, advance, alternate } of lineGlyphs) {
      if (texture) {
        const key = char + (alternate ? 'alternate' : '');
        if (!cropped.has(key)) cropped.set(key, cropColoredGlyph(atlas, texture, char, alternate));
        context.drawImageInRect(cropped.get(key), new Rect(
          x * pixelScale, y * pixelScale, advance * size * pixelScale, glyphHeight * size * pixelScale,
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
  return { image: context.getImage(), size: new Size(width * points, height * points) };
}
