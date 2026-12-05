import { detectCoverMaterial as predict, type CoverMaterial } from '../../scripts/cover-classifier/inference';
import type { EdgeRepeat } from '../../scripts/cover-classifier/edgeRepeat.ts';
import type { ImportMode } from './ImportTypes.ts';
import type { Sample } from './ImportPoster.ts';

const recommendedLayouts: Record<CoverMaterial, ImportMode> = {
  solid: 'solid', periodic: 'texture', irregular: 'soft', landscape: 'preserve',
};

export interface CoverRecommendation {
  mode: ImportMode;
  material: CoverMaterial | 'mixed';
  source: 'network' | 'uniform-border' | 'periodic-border' | 'transfer';
  uncertain?: boolean;
  sample?: Sample;
  repeat?: EdgeRepeat;
}

export async function classifyCover(canvas: HTMLCanvasElement): Promise<CoverRecommendation> {
  const resultV2 = await import('../../scripts/cover-classifier/transfer')
    .then(model => model.detectWithTransfer(canvas)).catch(error => {
      console.warn('Cover model could not score this image:', error);
      return null;
    });
  if (resultV2) {
    const { material, sample, repeat } = resultV2;
    if (repeat) {
      const zone = repeat.kind === 'tile' ? {x: 0, y: 0, w: repeat.period, h: 1}
        : {x: .64, y: 0, w: .32, h: 1};
      return {mode:'texture', material:'periodic', source:'transfer', sample:zone, repeat};
    }
    const uncertain = resultV2.uncertain || (material === 'solid' && !resultV2.solidSupported) ||
      (material === 'periodic' && !resultV2.textureSupported);
    return { mode: material === 'mixed' || uncertain ? 'preserve' : recommendedLayouts[material],
      material, source:'transfer', uncertain, sample };
  }
  const result = predict(canvas);
  const uncertain = result.source === 'network';
  return {
    mode: uncertain ? 'preserve' : recommendedLayouts[result.material],
    material: result.material,
    source: result.source,
    uncertain,
  };
}
