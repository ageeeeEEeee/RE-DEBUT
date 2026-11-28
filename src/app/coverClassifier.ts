import { detectCoverMaterial as predict, type CoverMaterial } from '../../scripts/cover-classifier/inference';
import type { ImportMode } from './ImportTypes.ts';

const recommendedLayouts: Record<CoverMaterial, ImportMode> = {
  solid: 'solid', periodic: 'texture', irregular: 'soft', landscape: 'preserve',
};

export interface CoverRecommendation {
  mode: ImportMode;
  material: CoverMaterial;
  source: 'network' | 'uniform-border' | 'periodic-border';
}

export async function classifyCover(canvas: HTMLCanvasElement): Promise<CoverRecommendation> {
  const result = predict(canvas);
  return {
    mode: recommendedLayouts[result.material],
    material: result.material,
    source: result.source,
  };
}
