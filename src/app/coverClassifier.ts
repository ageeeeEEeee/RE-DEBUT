import { detectCoverMaterial as predict, type CoverMaterial } from '../../scripts/cover-classifier/inference';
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
}

export async function classifyCover(canvas: HTMLCanvasElement): Promise<CoverRecommendation> {
  const resultV2 = await import('../../scripts/cover-classifier/transfer')
    .then(model => model.detectWithTransfer(canvas)).catch(error => {
      console.warn('Cover model could not score this image:', error);
      return null;
    });
  if (resultV2) {
    const { material, uncertain, sample }=resultV2;
    return { mode: material==='mixed' || uncertain ? 'preserve' : recommendedLayouts[material],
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
