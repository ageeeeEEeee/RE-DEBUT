import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm';
import wasmAsset from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';
import wasmLoader from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
import encoderAsset from './mobilenet-cover.onnx?url';
import head from './transfer-model.json' with { type: 'json' };
import { analyzeBackground, backgroundSide } from './background.ts';
import { findEdgeRepeat, hasEdgeDetail } from './edgeRepeat.ts';
import { readSample, type CoverMaterial } from './inference.ts';

const width = 224;
const mean = [.485, .456, .406];
const std = [.229, .224, .225];
let session: Promise<InferenceSession | null> | undefined;

function encoder() {
  if (!session) {
    env.wasm.numThreads = 1;
    env.wasm.initTimeout = 12000;
    env.wasm.wasmPaths = {wasm:new URL(wasmAsset, location.href).href, mjs:new URL(wasmLoader, location.href).href};
    session = InferenceSession.create(encoderAsset, {executionProviders:['wasm']}).catch(error => {
      console.warn('Cover model could not initialize:', error);
      return null;
    });
  }
  return session;
}

export async function detectWithTransfer(canvas: HTMLCanvasElement) {
  const model = await encoder();
  if (!model) return null;
  const rgb = readSample(canvas,width);
  const plane = width * width;
  const values = new Float32Array(plane * 3);
  for (let p = 0; p < plane; p++) for (let channel = 0; channel < 3; channel++) {
    values[channel * plane + p] = (rgb[p*3+channel]/255 - mean[channel])/std[channel];
  }
  const { embedding } = await model.run({pixel_values:new Tensor('float32', values, [1,3,width,width])});
  const vector = embedding.data as Float32Array;
  const magnitude = Math.max(1e-8, Math.sqrt(vector.reduce((n,p)=>n+p*p,0)));
  const boundary = readSample(canvas, backgroundSide);
  const background = analyzeBackground(boundary);
  const features = [
    ...Array.from(vector, p => p / magnitude),
    ...background.stats.map((p,i)=>Math.max(-4,Math.min(4,(p-head.geometryMean[i])/head.geometryStd[i])) * head.geometryScale),
  ];
  const logits = head.bias.slice();
  for(let i=0; i<features.length; i++) for(let j=0; j<logits.length; j++) {
    logits[j] += features[i]*head.weights[i][j];
  }
  const most= Math.max(...logits);
  const probabilities = (temperature: number) => {
    const exp = logits.map(p=>Math.exp((p-most)/temperature));
    const sum = exp.reduce((a,b)=>a+b,0);
    return exp.map(s=>s/sum);
  };
  const scores=probabilities(head.temperature);
  const ranked=[...scores].sort((a,b)=>b-a);
  const patternAtBoundary = background.patternBothSides && hasEdgeDetail(boundary);
  let best = scores.indexOf(ranked[0]);
  if (head.geometryPolicy && best!==3 && (head.geometryPolicy!==2 || probabilities(1)[3]<.29)) {
    const repeats = background.periodic>=4 ||
      (head.geometryPolicy===3 && background.periodic>=2 && background.patternQuality>=.74);
    if (background.solid>=6 && background.uniformCorners>=3) best=0;
    else if (repeats && background.solid<6 && patternAtBoundary) best=1;
  }
  const material=head.labels[best] as CoverMaterial | 'mixed';
  return {
    material,
    uncertain: material === 'mixed' || ranked[0] < head.reviewScore || ranked[0]-ranked[1] < head.reviewMargin,
    solidSupported: background.solid >= 4 && background.uniformCorners >= 2,
    textureSupported: background.periodic >= 2 && patternAtBoundary,
    repeat: material !== 'landscape' ? findEdgeRepeat(boundary) : undefined,
    sample: material==='periodic' && background.periodic >= 2 ? background.patternSample
      : material==='irregular' ? background.smoothSample : undefined,
  };
}
