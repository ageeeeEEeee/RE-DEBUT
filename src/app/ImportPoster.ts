import type { ImportMode } from './ImportTypes.ts';
import type { EdgeRepeat } from '../../scripts/cover-classifier/edgeRepeat.ts';

export type Sample = { x: number; y: number; w: number; h: number };
export type PosterSetup = { mode: ImportMode; color: string; sample: Sample; repeat?: EdgeRepeat };
const bounded = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const mod = (n: number, d: number) => ((n % d) + d) % d;
export function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width)); canvas.height = Math.max(1, Math.round(height));
  return canvas;
}
export async function decodeCover(blob: Blob, limit: number) {
  const signature = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  const isPng = [137,80,78,71,13,10,26,10].every((value, i) => signature[i] === value);
  if (!isPng && !(signature[0] === 255 && signature[1] === 216 && signature[2] === 255))
    throw Error('文件内容不是有效的 JPG 或 PNG。');
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = canvasOf(image.naturalWidth * scale, image.naturalHeight * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally { URL.revokeObjectURL(url); }
}
export function canvasBlob(canvas: HTMLCanvasElement, format = 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('图片生成失败。')), format, .94));
}
export function colorAt(canvas: HTMLCanvasElement, x: number, y: number) {
  const data = canvas.getContext('2d')!.getImageData(bounded(Math.floor(x * canvas.width), 0, canvas.width - 1),
    bounded(Math.floor(y * canvas.height), 0, canvas.height - 1), 1, 1).data;
  return '#' + [...data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join('');
}
export function initialSample(canvas: HTMLCanvasElement) {
  // Prefer an edge area close to the dominant edge colour, away from text and faces.
  const colors = [.12, .28, .45, .6, .76, .9].map(y => ({ y, hex: colorAt(canvas, .035, y) }));
  const rgb = (hex: string) => [1,3,5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const score = (color: string) => colors.reduce((sum, peer) => sum + rgb(color).reduce(
    (total, value, i) => total + Math.abs(value - rgb(peer.hex)[i]), 0), 0);
  colors.sort((a, b) => score(a.hex) - score(b.hex));
  const best = colors[0];
  return { color: best.hex, sample: { x: 0, y: bounded(best.y - .15, 0, .7), w: .26, h: .3 } };
}

// Fit the repeating translation vectors of the selected background. The horizontal
// vector may also move vertically, preserving the slope of diagonals and offset rows.
function textureField(source: HTMLCanvasElement, sample: Sample) {
  const scale = Math.min(1, 420 / Math.max(source.width, source.height));
  const small = canvasOf(source.width * scale, source.height * scale);
  const smallCtx = small.getContext('2d', { willReadFrequently: true })!;
  smallCtx.drawImage(source, 0, 0, small.width, small.height);
  const x0 = bounded(Math.floor(sample.x * small.width), 0, small.width - 1);
  const y0 = bounded(Math.floor(sample.y * small.height), 0, small.height - 1);
  const width = bounded(Math.round(sample.w * small.width), 1, small.width - x0);
  const height = bounded(Math.round(sample.h * small.height), 1, small.height - y0);
  const pixels = smallCtx.getImageData(x0, y0, width, height).data;
  const distance = (a: number, b: number) =>
    (Math.abs(pixels[a] - pixels[b]) + Math.abs(pixels[a + 1] - pixels[b + 1]) + Math.abs(pixels[a + 2] - pixels[b + 2])) / 3;
  function mismatch(dx: number, dy: number) {
    let total = 0, count = 0;
    const step = Math.max(1, Math.floor(Math.sqrt(width * height) / 65));
    const endX = width - dx, endY = Math.min(height, height - dy);
    // A fixed stride can alias perfectly with a stripe or checkerboard. Sample the
    // whole small swatch and both pixel parities in larger ones.
    for (let row = Math.max(0, -dy); row < endY; row += step)
      for (let col = 0; col < endX; col += step) {
        const seed = ((Math.imul(row + 1, 73856093) ^ Math.imul(col + 7, 19349663)) >>> 0);
        const y = Math.min(endY - 1, row + (seed >>> 8) % step);
        const x = Math.min(endX - 1, col + (seed >>> 15) % step);
        const i = (y * width + x) * 4;
        total += distance(i, i + (dy * width + dx) * 4); count++;
      }
    return count ? total / count : Infinity;
  }
  const maxX = Math.max(1, Math.floor(width / 2)), maxY = Math.max(1, Math.floor(height / 2));
  const yErrors = Array.from({ length: maxY }, (_, n) => mismatch(0, n + 1));
  function period(errors: number[]) {
    const min = Math.min(...errors);
    // Prefer the first local minimum near the best match. This keeps fundamental periods.
    const first = errors.findIndex((error, i) => error <= min * 1.12 + .85 &&
      error <= (errors[i - 1] ?? Infinity) && error <= (errors[i + 1] ?? Infinity));
    return (first < 0 ? errors.indexOf(min) : first) + 1;
  }
  const dy = period(yErrors);
  const shifts: number[] = [], xErrors: number[] = [];
  for (let dx = 1; dx <= maxX; dx++) {
    let best = mismatch(dx, 0), shift = 0;
    for (let d = 1; d <= Math.min(8, maxY - 1); d++) for (const delta of [-d, d]) {
      const error = mismatch(dx, delta) + .12 * d;
      if (error < best) { best = error; shift = delta; }
    }
    shifts.push(shift); xErrors.push(best);
  }
  const dx = period(xErrors), shift = shifts[dx - 1];
  const mean = [0,0,0];
  for (let i = 0; i < pixels.length; i += 4)
    for (let c = 0; c < 3; c++) mean[c] += pixels[i + c] / (width * height);
  const spread = Math.sqrt(pixels.reduce((n, v, i) => i % 4 === 3 ? n : n + (v - mean[i % 4]) ** 2, 0) / (width * height * 3));
  const fits = Math.max(yErrors[dy - 1], xErrors[dx - 1]) <= Math.max(3, spread * .47);
  // Use sampled colour and grain for irregular patches. Never tile a photo fragment.
  return { small, pixels, width, x0, y0, dx, dy, shift, mean, spread, fits };
}
function extendTexture(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, sample: Sample,
  left: number, top: number, artW: number, artH: number) {
  const field = textureField(source, sample);
  const image = ctx.createImageData(ctx.canvas.width, ctx.canvas.height);
  const sx = field.small.width / artW, sy = field.small.height / artH;
  for (let y = 0, i = 0; y < image.height; y++) {
    const coverY = Math.floor((y - top) * sy) - field.y0;
    for (let x = 0; x < image.width; x++, i += 4) {
      const coverX = Math.floor((x - left) * sx) - field.x0;
      const goX = Math.floor(coverX / field.dx);
      const py = mod(coverY - goX * field.shift, field.dy);
      const pix = (py * field.width + mod(coverX, field.dx)) * 4;
      if (field.fits) {
        for (let c = 0; c < 3; c++) image.data[i + c] = field.pixels[pix + c];
      } else {
        const noise = ((((x * 1597334677) ^ (y * 3812015801)) >>> 0) % 97 / 96 - .5) * Math.min(19, field.spread);
        for (let c = 0; c < 3; c++) image.data[i + c] = field.mean[c] + noise;
      }
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return field.fits;
}

function extendEdgeRepeat(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, repeat: EdgeRepeat,
  left: number, top: number, artW: number, artH: number) {
  if (repeat.kind === 'tile') {
    // The first period ends where the next would begin at the cover's left edge.
    const width = source.width * repeat.period;
    const ribbon = canvasOf(width, source.height);
    ribbon.getContext('2d')!.drawImage(source, 0, 0, width, source.height, 0, 0, ribbon.width, ribbon.height);
    const pattern = ctx.createPattern(ribbon, 'repeat-x');
    if (!pattern) return false;
    pattern.setTransform(new DOMMatrix().translate(left, top).scale(artW * repeat.period / ribbon.width, artH / ribbon.height));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, top, Math.ceil(left) + 1, artH);
    return true;
  }

  // Read the line colors from the unobstructed side. Use the cover's boundary
  // color near the join so a narrow printed paper margin can stay visible.
  const paper = canvasOf(1, source.height);
  const paperCtx = paper.getContext('2d')!;
  // Sample each row separately so width reduction cannot blur thin lines
  // across adjacent rows. A median also ignores isolated marks on the paper.
  const stripLeft = Math.floor(source.width * .64);
  const stripWidth = Math.max(1, Math.floor(source.width * .32));
  const strip = source.getContext('2d')!.getImageData(stripLeft, 0, stripWidth, source.height).data;
  const columns = [.02, .24, .49, .75, .94].map(fraction => Math.floor(fraction * stripWidth));
  const rows = paperCtx.createImageData(1, source.height);
  for (let y = 0; y < source.height; y++) {
    for (let channel = 0; channel < 3; channel++) {
      const values = columns.map(x => strip[(y * stripWidth + x) * 4 + channel]);
      rows.data[y * 4 + channel] = values.sort((a, b) => a - b)[2];
    }
    rows.data[y * 4 + 3] = 255;
  }
  paperCtx.putImageData(rows, 0, 0);
  ctx.drawImage(paper, 0, top, Math.ceil(left) + 1, artH);

  const margin = canvasOf(Math.max(2, artW * .026), artH);
  const marginCtx = margin.getContext('2d')!;
  marginCtx.drawImage(source, 0, 0, 1, source.height, 0, 0, margin.width, margin.height);
  marginCtx.globalCompositeOperation = 'destination-in';
  const mask = marginCtx.createLinearGradient(0, 0, margin.width, 0);
  mask.addColorStop(0, 'transparent');
  mask.addColorStop(1, 'black');
  marginCtx.fillStyle = mask;
  marginCtx.fillRect(0, 0, margin.width, margin.height);
  ctx.drawImage(margin, left - margin.width, top, margin.width, artH);
  return true;
}

function extendSoftly(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, sample: Sample, left: number) {
  // Downsample only the selected background. Keep the low-frequency colours
  // while avoiding obvious repeats of silhouettes, lettering and sharp edges.
  const colours = canvasOf(8, 18);
  const sampler = colours.getContext('2d')!;
  sampler.imageSmoothingQuality = 'high';
  sampler.drawImage(source, sample.x * source.width, sample.y * source.height,
    sample.w * source.width, sample.h * source.height, 0, 0, colours.width, colours.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(colours, 0, 0, Math.ceil(left) + 1, ctx.canvas.height);
  ctx.restore();
}
export function renderImportPoster(source: HTMLCanvasElement, setup: PosterSetup, width = 1200) {
  const canvas = canvasOf(width, width / 2.16);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = setup.color; ctx.fillRect(0, 0, w, h);
  const inset = setup.mode === 'preserve' ? h * .08 : 0;
  const scale = Math.min((h - inset * 2) / source.height, (w * .6 - inset) / source.width);
  const artW = source.width * scale, artH = source.height * scale;
  const left = w - inset - artW, top = (h - artH) / 2;
  let regular = true;
  if (setup.mode === 'texture') {
    regular = setup.repeat ? extendEdgeRepeat(ctx, source, setup.repeat, left, top, artW, artH)
      : extendTexture(ctx, source, setup.sample, left, top, artW, artH);
  }
  if (setup.mode === 'soft') extendSoftly(ctx, source, setup.sample, left);
  if (setup.mode === 'preserve') {
    ctx.shadowColor = 'rgba(0,0,0,.21)'; ctx.shadowBlur = h * .044; ctx.shadowOffsetY = h * .014;
  }
  ctx.drawImage(source, left, top, artW, artH);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const test = canvasOf(1, 1), colorCtx = test.getContext('2d')!;
  colorCtx.drawImage(canvas, w * .04, h * .25, w * .32, h * .5, 0, 0, 1, 1);
  const rgb = [...colorCtx.getImageData(0,0,1,1).data.slice(0,3)].map(v => {
    const u = v / 255; return u <= .04045 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4;
  });
  const ink = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2] > .18 ? '#14141a' : '#ffffff';
  return { canvas, ink, regular };
}
export function addPosterDate(canvas: HTMLCanvasElement, date: string, ink: string) {
  const ctx = canvas.getContext('2d')!, h = canvas.height;
  ctx.fillStyle = ink; ctx.textBaseline = 'middle';
  ctx.font = '650 ' + Math.round(h * .185) + 'px system-ui, sans-serif';
  ctx.fillText(date.slice(0, 4), canvas.width * .06, h * .41, canvas.width * .32);
  ctx.fillText(date.slice(5).replace('-', '.'), canvas.width * .06, h * .62, canvas.width * .32);
}
