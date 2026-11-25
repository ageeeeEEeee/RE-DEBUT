/* global Color, DrawContext, Rect, Size */
import { coverDesigns, coverPatterns, defaultCoverDesign } from '../data/cover-designs';
import { bundledCover, coverPatternAsset } from '../data/cover-assets';
import defaultArtwork from './artwork/default-medium.jpg?inline';
import shadowArtwork from './artwork/cover-shadow.png?inline';
import { localImage } from './resources.mjs';

const posterHeight = 316;
const mediumWidth = 676;
const fields = import.meta.glob('./artwork/journey-fields/*.jpg', {
  eager: true, query: '?inline', import: 'default',
});

const offlineCovers = import.meta.glob('./artwork/offline-covers/*.jpg', {
  eager: true, query: '?inline', import: 'default',
});

function paintPattern(context, id, width, height) {
  const pattern = coverPatterns[id];
  const image = pattern && localImage(coverPatternAsset(id));
  if (!image) return false;
  if (pattern.mode === 'field') {
    const scale = Math.max(width / image.size.width, height / image.size.height);
    const fieldWidth = image.size.width * scale;
    const fieldHeight = image.size.height * scale;
    context.drawImageInRect(image, new Rect((width - fieldWidth) / 2, (height - fieldHeight) / 2, fieldWidth, fieldHeight));
    return true;
  }
  const tileWidth = pattern.tileSize;
  const tileHeight = tileWidth * image.size.height / image.size.width;
  for (let y = 0; y < height; y += tileHeight) {
    for (let x = 0; x < width; x += tileWidth) {
      context.drawImageInRect(image, new Rect(x, y, tileWidth, tileHeight));
    }
  }
  return true;
}

function centeredCover(record, image, background, wide) {
  const width = wide ? mediumWidth : posterHeight;
  const context = new DrawContext();
  context.size = new Size(width, posterHeight);
  context.setFillColor(new Color(background));
  context.fillRect(new Rect(0, 0, width, posterHeight));
  const fieldAsset = fields['./artwork/journey-fields/' + record.id + '.jpg'];
  const panoramaAsset = fields['./artwork/journey-fields/' + record.id + '.panorama.jpg'];
  const panorama = wide && localImage(panoramaAsset);
  if (panorama) {
    const scale = Math.max(width / panorama.size.width, posterHeight / panorama.size.height);
    const w = panorama.size.width * scale;
    const h = panorama.size.height * scale;
    context.drawImageInRect(panorama, new Rect(width - w, (posterHeight - h) / 2, w, h));
    return context.getImage();
  }
  const field = wide && localImage(fieldAsset);
  if (field || (!wide && (fieldAsset || panoramaAsset))) {
    const coverWidth = image.size.width * posterHeight / image.size.height;
    if (wide) {
      const seam = width - coverWidth;
      const end = seam + posterHeight / 8;
      const fieldWidth = Math.max(end, field.size.width * posterHeight / field.size.height);
      context.drawImageInRect(image, new Rect(seam, 0, coverWidth, posterHeight));
      context.drawImageInRect(field, new Rect(end - fieldWidth, 0, fieldWidth, posterHeight));
    } else {
      const scale = Math.max(width / image.size.width, posterHeight / image.size.height);
      const w = image.size.width * scale;
      const h = image.size.height * scale;
      context.drawImageInRect(image, new Rect((width - w) / 2, (posterHeight - h) / 2, w, h));
    }
    return context.getImage();
  }
  const patterned = paintPattern(context, record.id, width, posterHeight);

  const heightLimit = wide ? 188 : 158;
  const scale = Math.min((wide ? 368 : 222) / image.size.width, heightLimit / image.size.height);
  const coverWidth = image.size.width * scale;
  const coverHeight = image.size.height * scale;
  const x = (width - coverWidth) / 2;
  const y = (posterHeight - coverHeight) / 2 - (wide ? 8 : 18);
  const shadow = patterned && localImage(shadowArtwork);
  if (shadow) {
    const padding = wide ? 23 : 18;
    context.drawImageInRect(shadow, new Rect(x - padding, y - padding, coverWidth + padding * 2, coverHeight + padding * 2));
  }
  context.drawImageInRect(image, new Rect(x, y, coverWidth, coverHeight));
  return context.getImage();
}

export function widgetPoster(record, wide) {
  if (record?.artwork) {
    const file = bundledCover(record.artwork) ?? offlineCovers['./artwork/offline-covers/' + record.id + '.jpg'];
    const image = localImage(file);
    if (image) {
      const [background, ink] = coverDesigns[record.id] ?? defaultCoverDesign;
      return { image: centeredCover(record, image, background, wide), ink };
    }
  }
  const image = wide && localImage(defaultArtwork);
  if (image) return { image };
}
