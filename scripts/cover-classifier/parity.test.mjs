import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { classifyCoverPixels, detectCoverMaterialPixels } from './inference.ts';
import probes from './parity.json' with { type: 'json' };
import newModel from './four-evaluation.json' with { type: 'json' };

test('browser arithmetic matches the exported Python model on identical RGB inputs', () => {
  for (const { seed, scores } of probes) {
    const pixels = new Uint8Array(32 * 32 * 3);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        for (let c = 0; c < 3; c++) {
          pixels[(y*32+x)*3+c] = (x*seed + y*3 + c*31 + ((Math.floor(x/7) + Math.floor(y/5)) % 2)*50) % 256;
        }
      }
    }
    const result = classifyCoverPixels(pixels);
    for (const [i, label] of ['solid', 'texture', 'preserve'].entries()) {
      assert.ok(Math.abs(result.scores[label] - scores[i]) < 1e-8, `${seed} / ${label}`);
    }
    assert.ok(result.strategy in result.scores);
  }
});

test('solid and periodic rim checks agree with Python on five labelled, independent synthetic covers', () => {
  const path = new URL('./geometry-parity.json.gz', import.meta.url);
  const controls = JSON.parse(gunzipSync(readFileSync(path)));
  const evidence = {
    'solid-portrait': 'uniform-border',
    'parallel-lines': 'periodic-border',
    'checks-and-subject': 'periodic-border',
    'landscape': 'network',
    'stripes-on-clothing': 'network',
  };
  for (const sample of controls) {
    const prediction = classifyCoverPixels(Buffer.from(sample.rgb32, 'base64'), Buffer.from(sample.rgb96, 'base64'));
    assert.equal(prediction.source, evidence[sample.id]);
    assert.equal(prediction.source, sample.evidence);
    assert.equal(prediction.strategy, sample.combined);
    assert.equal(prediction.needsReview, true);
    for (const [i, label] of ['solid', 'texture', 'preserve'].entries()) {
      assert.ok(Math.abs(prediction.scores[label] - sample.scores[i]) < 1e-8);
    }
    // In negative controls the network still errs, but clothing never promotes a cover to a verified rim pattern.
    if (prediction.source !== 'network') assert.equal(prediction.strategy, sample.expected);
  }
});

test('four-class CNN matches Python on identical RGB input', () => {
  const rgb = Uint8Array.from({ length: 32 * 32 * 3 }, (_, i) => {
    const x = Math.floor(i / 3) % 32, y = Math.floor(i / 96);
    return (17 * x + 3 * y + 31 * (i % 3) + ((Math.floor(x / 7) + Math.floor(y / 5)) % 2) * 50) % 256;
  });
  const result = detectCoverMaterialPixels(rgb);
  assert.equal(result.scores.length, 4);
  result.scores.forEach((score, i) => assert.ok(Math.abs(score - newModel.parity[i]) < 1e-8));
});
