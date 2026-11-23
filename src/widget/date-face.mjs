
/* global Color, DrawContext, Path, Point, Size */
import faces from '../assets/fonts/cover-dates/widget-outlines.json';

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

export function coverDateImage(id, date, layout, wide, ink) {
  const face = faces[id];
  if (!face) return;
  const [top, bottom, glyphs] = face;
  const singleLine = !wide || layout === 'inline';
  const labels = singleLine ? [date] : [date.slice(0, 4), date.slice(5)];
  const lines = labels.map((label, index) => {
    const size = layout === 'caption' && index === 0 ? .68 : layout === 'trailing' && index === 1 ? .76 : 1;
    const offset = layout === 'staggered' && index === 1 ? 175 : 0;
    const glyphsInLabel = Array.from(label, char => glyphs[char]);
    const width = glyphsInLabel.reduce((sum, [advance]) => sum + advance * size, 0);
    return { size, offset, width, glyphs: glyphsInLabel };
  });

  const gap = 75;
  const width = Math.max(...lines.map(line => line.width + line.offset));
  const height = lines.reduce((sum, line) => sum + (top - bottom) * line.size, 0) + (lines.length - 1) * gap;
  const points = Math.min((wide ? 160 : 123) / width, (wide ? 30 : 17) / height);
  const density = 3;
  const pixelScale = points * density;
  const context = new DrawContext();
  context.opaque = false;
  context.size = new Size(Math.ceil(width * pixelScale), Math.ceil(height * pixelScale));

  context.setFillColor(new Color(ink));
  let y = 0;
  for (const { size, offset, width: lineWidth, glyphs: lineGlyphs } of lines) {
    let x = offset;
    if (layout === 'trailing') x = width - lineWidth;
    if (layout === 'centered') x = (width - lineWidth) / 2;
    const baseline = y + top * size;
    for (const [advance, commands] of lineGlyphs) {
      const path = new Path();
      drawGlyph(path, commands, x / size, baseline / size, pixelScale * size);
      context.addPath(path);
      context.fillPath();
      x += advance * size;
    }
    y += (top - bottom) * size + gap;
  }
  return { image: context.getImage(), size: new Size(width * points, height * points) };
}
