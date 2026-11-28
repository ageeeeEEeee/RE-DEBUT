import type { ImportMode } from './coverClassifier.ts';

export type ImportKind = '专辑' | '单曲' | '影像' | '活动';
export type ImportMetadata = {
  group: string; debut: string; title: string; date: string; kind: ImportKind; filename: string;
};
export type ImportSaveItem = {
  group: string; debut: string; title: string; date: string; kind: ImportKind;
  cover: Blob; poster: Blob; mode: ImportMode; color: string; ink: string;
  source?: string; description?: string;
};
