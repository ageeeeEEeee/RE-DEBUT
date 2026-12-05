import assert from 'node:assert/strict';
import test from 'node:test';
import { findEdgeRepeat, hasEdgeDetail, repeatSide } from '../scripts/cover-classifier/edgeRepeat.ts';

function sheet(draw: (x: number, y: number) => [number, number, number]) {
  const pixels = new Uint8Array(repeatSide ** 2 * 3);
  for (let y = 0; y < repeatSide; y++) {
    for (let x = 0; x < repeatSide; x++) pixels.set(draw(x, y), (y * repeatSide + x) * 3);
  }
  return pixels;
}

function diagonal(x: number, y: number): [number, number, number] {
  return (x + y) % 16 < 6 ? [30, 53, 64] : [180, 193, 206];
}

test('finds a diagonal period in an unobstructed edge while leaving a central motif alone', () => {
  const pixels = sheet((x, y) => x > 76 && x < 111 && y > 54 && y < 142 ? [180, 26, 41] : diagonal(x, y));
  const repeat = findEdgeRepeat(pixels);
  assert.equal(repeat?.kind, 'tile');
  assert.equal(hasEdgeDetail(pixels), true);
  assert.ok(Math.abs(repeat.period * repeatSide - 16) < .25);
});

test('rejects repeating foreground and obstruction inside the proposed ribbon', () => {
  const centre = sheet((x, y) => x > 40 && x < 151 && y > 36 && y < 161 ? diagonal(x, y) : [229, 218, 195]);
  const obstructed = sheet((x, y) => x < 21 && y > 67 && y < 85 ? [219, 10, 45] : diagonal(x, y));
  assert.equal(findEdgeRepeat(centre), undefined);
  assert.equal(hasEdgeDetail(centre), false);
  assert.equal(findEdgeRepeat(obstructed), undefined);
});

test('recognizes faint ruled paper surrounding a drawing and rejects a lone painted horizon', () => {
  const rules = sheet((x, y) => {
    if (x > 30 && x < 111 && Math.abs(y - x) < 12) return [13, 20, 29];
    const value = x >= 6 && x <= 187 && y > 18 && y % 8 === 1 ? 226 : 250;
    return [value, value, value];
  });
  const sky = sheet((x, y) => y + x / 40 < 111 ? [154, 203, 233] : [103, 126, 84]);
  assert.deepEqual(findEdgeRepeat(rules), {kind:'rules'});
  assert.equal(findEdgeRepeat(sky), undefined);
});
