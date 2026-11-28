import { catalog } from './catalog.ts';
import { coverPatterns } from './cover-designs.ts';

const originals = import.meta.glob<string>('../assets/bundled-covers/*.jpg', { eager: true, import: 'default', query: '?url' });
const archiveSleeves = import.meta.glob<string>('../widget/artwork/offline-covers/*.jpg', { eager: true, import: 'default', query: '?url' });
export const archiveSleeve = (id: string) => archiveSleeves['../widget/artwork/offline-covers/' + id + '.jpg'];
const patterns = import.meta.glob<string>('../assets/cover-patterns/*.{jpg,png}', { eager: true, import: 'default', query: '?url' });
const extensions = import.meta.glob<string>('../assets/journey-extensions/*.webp', { eager: true, import: 'default', query: '?url' });

const originalsByUrl = new Map<string, string>();
for (const { id, artwork } of catalog) {
  const asset = originals['../assets/bundled-covers/' + id + '.jpg'];
  if (artwork && asset) originalsByUrl.set(artwork, asset);
}

export const bundledCover = (url: string) => originalsByUrl.get(url);
export const coverPatternAsset = (id: string) =>
  patterns['../assets/cover-patterns/' + id + (coverPatterns[id]?.mode === 'field' ? '.jpg' : '.png')];
export const journeyPanorama = (id: string) => extensions['../assets/journey-extensions/' + id + '.panorama.webp'];
export const journeyExtension = (id: string) => journeyPanorama(id) ?? extensions['../assets/journey-extensions/' + id + '.webp'];
