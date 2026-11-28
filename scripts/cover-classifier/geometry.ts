// Check eight disjoint rim windows at a higher resolution than the neural network.
// Centre lettering or a patterned jacket cannot, by itself, satisfy the rim vote.
export const geometrySide = 96;
export type RimEvidence = 'uniform-border' | 'periodic-border' | 'network';

export function inspectRim(rgb: ArrayLike<number>): RimEvidence {
  if (rgb.length !== 96 * 96 * 3) throw new Error('Expected a 96 × 96 RGB sample.');
  const starts = [[0,0],[36,0],[72,0],[0,36],[72,36],[0,72],[36,72],[72,72]];
  const corners = [0, 2, 5, 7];
  function qualifies(matches: boolean[]) {
    return matches.filter(Boolean).length >= 6 && corners.filter(i => matches[i]).length >= 3;
  }
  const windows = starts.map(([ox, oy]) => {
    const cells: number[] = [];
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) cells.push(3 * ((oy+y)*96 + ox+x));
    return cells;
  });
  const samples = windows.flat();
  const bg = [0,1,2].map(c => {
    const values = samples.map(i => rgb[i+c]).sort((a,b) => a-b);
    return (values[values.length/2-1] + values[values.length/2]) * .5;
  });
  const uniform = windows.map(w => {
    let near = 0;
    for (const i of w) {
      if (Math.abs(rgb[i]-bg[0]) <= 4 && Math.abs(rgb[i+1]-bg[1]) <= 4 && Math.abs(rgb[i+2]-bg[2]) <= 4) near++;
    }
    return near / w.length >= .98;
  });
  if (qualifies(uniform)) return 'uniform-border';

  for (const horizontal of [true, false]) {
    const peaks = windows.map(() => 0);
    for (let displacement = 1; displacement <= 12; displacement++) {
      const votes = windows.map((w, idx) => {
        let sum = 0, pairs = 0;
        for (let y = 0; y < 24 - (horizontal ? 0 : displacement); y++) {
          for (let x = 0; x < 24 - (horizontal ? displacement : 0); x++) {
            const j = y * 24 + x;
            const a = w[j], b = w[j + displacement * (horizontal ? 1 : 24)];
            sum += Math.abs(rgb[a] - rgb[b]) + Math.abs(rgb[a+1] - rgb[b+1]) + Math.abs(rgb[a+2] - rgb[b+2]);
            pairs++;
          }
        }
        const error = sum / (3 * pairs);
        const previousPeak = peaks[idx];
        peaks[idx] = Math.max(previousPeak, error);
        // A fractional true period leaves a residual even at its nearest integer lag.
        // Compare this residual to the pattern's own contrast at a different phase.
        return displacement >= 3 && previousPeak >= 7 && error <= Math.min(24, previousPeak * .22);
      });
      if (qualifies(votes)) return 'periodic-border';
    }
  }
  return 'network';
}
