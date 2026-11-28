import exported from './model.json' with { type: 'json' };
import materialModel from './four-model.json' with { type: 'json' };
import { geometrySide, inspectRim, type RimEvidence } from './geometry.ts';

export type CoverStrategy = 'solid' | 'texture' | 'preserve';
export type CoverPrediction = {
  strategy: CoverStrategy;
  scores: Record<CoverStrategy, number>;
  needsReview: boolean;
  source: RimEvidence;
};

type Network = {mean: number[]; std: number[]; architecture: string; weights: Record<string, number[] | number[][]>};
const side = exported.side;
const labels: CoverStrategy[] = ['solid', 'texture', 'preserve'];

function describe(rgb: ArrayLike<number>) {
  if (rgb.length !== side * side * 3) throw new Error('Expected a 32 × 32 RGB sample.');
  const strips: number[][] = [[], [], [], []];
  const interior: number[] = [];
  const all: number[] = [];
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const p = y * side + x;
      all.push(p);
      if (y < 3) strips[0].push(p);
      if (y >= side - 3) strips[1].push(p);
      if (x < 3) strips[2].push(p);
      if (x >= side - 3) strips[3].push(p);
      if (y >= 8 && y < 24 && x >= 8 && x < 24) interior.push(p);
    }
  }
  function distance(p: number, q: number) {
    const a = p * 3, b = q * 3;
    return Math.max(Math.abs(rgb[a] - rgb[b]), Math.abs(rgb[a+1] - rgb[b+1]), Math.abs(rgb[a+2] - rgb[b+2]));
  }
  function averageDifference(p: number, q: number) {
    const a = p * 3, b = q * 3;
    return (Math.abs(rgb[a]-rgb[b]) + Math.abs(rgb[a+1]-rgb[b+1]) + Math.abs(rgb[a+2]-rgb[b+2])) / 765;
  }
  const rim = strips.flat();
  let best = -1, background = rim[0];
  for (let i = 0; i < rim.length; i += 12) {
    const n = rim.reduce((count, p) => count + Number(distance(p, rim[i]) <= 18), 0);
    if (n > best) { best = n; background = rim[i]; }
  }
  const differences: number[] = [], activities: number[] = [], luminances: number[] = [];
  const maps = Array.from({length: 256}, () => [0, 0, 0, 0]);
  for (const p of all) {
    const x = p % side, y = Math.floor(p / side);
    const intensity = (rgb[p*3] + rgb[p*3+1] + rgb[p*3+2]) / 765;
    const d = distance(p, background) / 255;
    const gx = averageDifference(p, x === side - 1 ? p : p + 1);
    const gy = averageDifference(p, y === side - 1 ? p : p + side);
    luminances.push(intensity);
    differences.push(d);
    activities.push((gx + gy) / 2);
    const cell = maps[Math.floor(y / 2) * 16 + Math.floor(x / 2)];
    cell[0] += intensity / 4;
    cell[1] += d / 4;
    cell[2] += gx / 4;
    cell[3] += gy / 4;
  }
  const features: number[] = [];
  for (const region of [...strips, all, interior]) {
    const accum = [0, 0, 0, 0];
    for (const p of region) {
      accum[0] += Number(differences[p] <= 18 / 255);
      accum[1] += differences[p];
      accum[2] += activities[p];
      accum[3] += Number(activities[p] > .06);
    }
    features.push(...accum.map(a => a / region.length));
  }
  for (const lag of [2, 4, 8]) {
    let vertical = 0, horizontal = 0;
    for (const p of all) {
      if (p >= side * lag) vertical += Math.abs(luminances[p] - luminances[p - side * lag]);
      if (p % side >= lag) horizontal += Math.abs(luminances[p] - luminances[p - lag]);
    }
    features.push(vertical / (side * (side-lag)), horizontal / (side * (side-lag)));
  }
  return { features, maps };
}

function layer(network: Network, name: string, values: number[]) {
  const matrix = network.weights[name] as number[][];
  const out = (network.weights[name + 'b'] as number[]).slice();
  for (let i = 0; i < values.length; i++) {
    for (let j = 0; j < out.length; j++) out[j] += values[i] * matrix[i][j];
  }
  return name === 'out' ? out : out.map(v => Math.max(0, v));
}

function convolve(network: Network, name: string, grid: number[][], width: number) {
  const next: number[][] = [];
  for (let y = 0; y <= width - 3; y += 2) {
    for (let x = 0; x <= width - 3; x += 2) {
      const patch: number[] = [];
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 3; dx++) patch.push(...grid[(y + dy) * width + x + dx]);
      }
      next.push(layer(network, name, patch));
    }
  }
  return next;
}

function scoresFor(network: Network, rgb: ArrayLike<number>) {
  const {features, maps} = describe(rgb);
  const input = features.map((v, i) => Math.max(-5, Math.min(5, (v - network.mean[i]) / network.std[i])));
  if (network.architecture === 'cnn') {
    input.push(...convolve(network, 'conv2', convolve(network, 'conv1', maps, 16), 7).flat());
  }
  const logits = layer(network, 'out', layer(network, 'dense2', layer(network, 'dense1', input)));
  const max = Math.max(...logits);
  const exp = logits.map(v => Math.exp(v - max));
  const total = exp.reduce((sum, v) => sum + v, 0);
  return exp.map(v => v / total);
}

/** Pure prediction from 32 × 32 RGB bytes in row-major order. */
export function classifyCoverPixels(rgb: ArrayLike<number>, rimPixels?: ArrayLike<number>): CoverPrediction {
  const [solid, texture, preserve] = scoresFor(exported, rgb);
  const source = rimPixels ? inspectRim(rimPixels) : 'network';
  const strategy = source === 'uniform-border' ? 'solid' : source === 'periodic-border' ? 'texture'
    : labels[[solid, texture, preserve].indexOf(Math.max(solid, texture, preserve))];
  const scores = {solid, texture, preserve};
  return { strategy, scores, source, needsReview: source !== 'network' || exported.threshold >= 1 || scores[strategy] < exported.threshold };
}

const materials = ['solid', 'periodic', 'irregular', 'landscape'] as const;
export type CoverMaterial = typeof materials[number];
export function detectCoverMaterialPixels(rgb: ArrayLike<number>, rimPixels?: ArrayLike<number>) {
  const scores = scoresFor(materialModel, rgb);
  const best = scores.indexOf(Math.max(...scores));
  const source = rimPixels ? inspectRim(rimPixels) : 'network';
  const material = source === 'uniform-border' ? 'solid' : source === 'periodic-border' ? 'periodic' : materials[best];
  return {material, source, scores};
}

export function readSample(source: HTMLImageElement | HTMLCanvasElement, side: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('浏览器无法读取这张封面的像素。');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, side, side);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, side, side);
  const rgba = ctx.getImageData(0, 0, side, side).data;
  const rgb = new Uint8Array(side * side * 3);
  for (let i = 0; i < side * side; i++) {
    rgb.set(rgba.subarray(i * 4, i * 4 + 3), i * 3);
  }
  return rgb;
}

export function classifyCover(source: HTMLImageElement | HTMLCanvasElement): CoverPrediction {
  return classifyCoverPixels(readSample(source, side), readSample(source, geometrySide));
}

export function detectCoverMaterial(source: HTMLImageElement | HTMLCanvasElement) {
  return detectCoverMaterialPixels(readSample(source, side), readSample(source, geometrySide));
}
