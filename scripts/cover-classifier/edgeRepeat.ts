// Find a translation that can be continued at the left edge of the artwork.
// Two separated strips must agree. A repeated foreground in the centre is not enough.
export const repeatSide = 192;

export type EdgeRepeat =
  | { kind: 'tile'; period: number }
  | { kind: 'rules' };

const bands = 8;
const stripWidth = 68;
const maxShift = 46;

function median(values: number[]) {
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)];
}

function shiftErrors(rgb: ArrayLike<number>, left: number, right: number) {
  const all: number[][] = [];
  for (let band = 0; band < bands; band++) {
    const start = band * repeatSide / bands;
    const end = (band + 1) * repeatSide / bands;
    const errors = [0];
    for (let dx = 1; dx <= maxShift; dx++) {
      let error = 0, samples = 0;
      for (let y = start; y < end; y += 3) {
        for (let x = left + (y / 3 + band) % 3; x + dx < right; x += 3) {
          const a = (y * repeatSide + x) * 3, b = a + dx * 3;
          for (let c = 0; c < 3; c++) error += Math.abs(rgb[a + c] - rgb[b + c]);
          samples += 3;
        }
      }
      errors.push(error / samples);
    }
    all.push(errors);
  }
  return all;
}

function hasPeak(errors: number[], dx: number) {
  if (errors[dx] > errors[dx - 1] || errors[dx] > errors[dx + 1]) return false;
  const off = Math.max(...errors.slice(Math.max(1, dx - 7), dx));
  const mismatch = errors[dx];
  return off >= 2.8 && mismatch <= Math.min(9, off * .42) && off - mismatch >= 2.4;
}

function ribbonMatches(rgb: ArrayLike<number>, shift: number) {
  const whole = Math.floor(shift), fraction = shift - whole;
  for (let band = 0; band < bands; band++) {
    let severe = 0, compared = 0;
    const start = band * repeatSide / bands;
    const end = (band + 1) * repeatSide / bands;
    for (let y = start; y < end; y++) for (let x = 0; x < whole; x++) {
      const a = (y * repeatSide + x) * 3, b = a + whole * 3;
      let difference = 0;
      for (let c = 0; c < 3; c++) {
        const translated = rgb[b + c] * (1 - fraction) + rgb[b + c + 3] * fraction;
        difference += Math.abs(rgb[a + c] - translated);
      }
      if (difference > 105) severe++;
      compared++;
    }
    if (severe > compared * .07) return false;
  }
  return true;
}

function detectTile(rgb: ArrayLike<number>): EdgeRepeat | undefined {
  const near = shiftErrors(rgb, 0, stripWidth);
  const far = shiftErrors(rgb, repeatSide - stripWidth, repeatSide);
  for (let dx = 3; dx < maxShift; dx++) {
    // A lone large resemblance can be a pair of foreground decorations.
    const minNear = dx <= 31 ? 7 : 8;
    if (near.filter(row => hasPeak(row, dx)).length < minNear ||
        far.filter(row => hasPeak(row, dx)).length < 5) continue;
    const central = median(near.map(row => row[dx]));
    const prev = median(near.map(row => row[dx - 1]));
    const next = median(near.map(row => row[dx + 1]));
    const curvature = prev + next - 2 * central;
    const offset = curvature > 0 ? .5 * (prev - next) / curvature : 0;
    const shift = dx + Math.max(-.5, Math.min(.5, offset));
    if (ribbonMatches(rgb, shift)) return {kind: 'tile', period: shift / repeatSide};
  }
}

function detectRules(rgb: ArrayLike<number>): EdgeRepeat | undefined {
  const at = (x: number, y: number) => {
    const i = (y * repeatSide + x) * 3;
    return (rgb[i] * 3 + rgb[i + 1] * 6 + rgb[i + 2]) / 10;
  };
  const levels = Array.from({length: repeatSide}, (_, y) => {
    const values = [123, 137, 153, 169, 181].map(x => at(x, y));
    const far = median(values);
    return {near: median([6, 8, 10, 12].map(x => at(x, y))), far, spread: values[4] - values[0]};
  });
  // Thin lines need much less contrast than the tile detector, but must agree
  // with the left margin and extend across most of the unobstructed right strip.
  const active = levels.slice(10, repeatSide - 6);
  if (median(active.map(row => row.spread)) > 3 ||
      active.filter(row => Math.abs(row.far - row.near) > 12).length > active.length * .15) return;
  const gradients = active.slice(1).map((row, i) => row.far - active[i].far);
  const edges = gradients.flatMap((value, i) => value < -5 &&
    value <= (gradients[i - 1] ?? 0) && value < (gradients[i + 1] ?? 0) ? [i] : []);
  if (edges.length < 9 || edges.at(-1)! - edges[0] < repeatSide * .64) return;
  const distances = edges.slice(1).map((edge, i) => edge - edges[i]);
  const spacing = median([...distances]);
  if (spacing < 4 || spacing > 20 || distances.filter(distance => Math.abs(distance - spacing) <= 1).length <
      distances.length * .76) return;
  if (active.filter(row => row.spread > 11).length > active.length * .17) return;
  return {kind: 'rules'};
}

export function findEdgeRepeat(rgb: ArrayLike<number>): EdgeRepeat | undefined {
  if (rgb.length !== repeatSide ** 2 * 3) return;
  return detectRules(rgb) ?? detectTile(rgb);
}

export function hasEdgeDetail(rgb: ArrayLike<number>) {
  let active = 0;
  for (let band = 0; band < 4; band++) {
    let transitions = 0, count = 0;
    for (let y = band * 48; y < (band + 1) * 48 - 2; y += 2) {
      for (let x = 1; x < 20; x += 2) {
        const a = (y * repeatSide + x) * 3;
        let dx = 0, dy = 0;
        for (let c = 0; c < 3; c++) {
          dx += Math.abs(rgb[a + c] - rgb[a + 6 + c]);
          dy += Math.abs(rgb[a + c] - rgb[a + repeatSide * 6 + c]);
        }
        if (Math.max(dx, dy) >= 33) transitions++;
        count++;
      }
    }
    if (transitions / count >= .11) active++;
  }
  return active >= 3;
}
