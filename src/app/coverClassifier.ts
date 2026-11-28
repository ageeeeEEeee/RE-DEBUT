import { classifyCover as predict } from '../../scripts/cover-classifier/inference';

export type ImportMode = 'solid' | 'texture' | 'preserve';

export interface CoverRecommendation {
  mode: ImportMode;
  source: 'network' | 'uniform-border' | 'periodic-border';
  needsReview: boolean;
}

export async function classifyCover(canvas: HTMLCanvasElement): Promise<CoverRecommendation> {
  const result = predict(canvas);
  return {
    mode: result.strategy,
    source: result.source,
    needsReview: result.needsReview,
  };
}
