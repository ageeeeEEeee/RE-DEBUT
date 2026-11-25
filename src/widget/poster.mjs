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
  const tileWidth = pattern.tileSize * (width === posterHeight ? .4 : 1);
  const tileHeight = tileWidth * image.size.height / image.size.width;
  for (let y = 0; y < height; y += tileHeight) {
    for (let x = 0; x < width; x += tileWidth) {
      context.drawImageInRect(image, new Rect(x, y, tileWidth, tileHeight));
    }
  }
  return true;
}

// Only full-bleed sleeves need this check. These artworks have lettering,
// signatures or a perimeter mark inside the native small widget's footer.
const footerLettering = new Set([
  'aespa-attitude', 'aespa-black-mamba', 'aespa-lifes-too-short', 'between', 'formula',
  'ilife-booster-pack', 'ilife-extra-pack', 'ilife-kiss-hug', 'ilife-mega-pack', 'ilife-megalife-live',
  'itzy-guess-who', 'ive-eleven-jp', 'ive-eleven', 'ive-fashion', 'ive-i-want', 'ive-ive-ive',
  'ive-ive-mine', 'ive-love-dive', 'ive-revive', 'izna-fancon', 'izna-handle-with-care',
  'izna-sass', 'lane-one', 'merry-happy', 'seventeen-17-carat', 'seventeen-debut',
  'seventeen-love-letter', 'seventeen-your-choice', 'twicetagram', 'what-is-love',
]);

function drawSleeve(context, image, boxWidth, boxHeight, centerX, top) {
  const scale = Math.min(boxWidth / image.size.width, boxHeight / image.size.height);
  const w = image.size.width * scale;
  const h = image.size.height * scale;
  context.drawImageInRect(image, new Rect(centerX - w / 2, top + (boxHeight - h) / 2, w, h));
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
  if (!wide && (fieldAsset || panoramaAsset)) {
    if (footerLettering.has(record.id)) {
      const custom = globalThis.REDEBUT_SLEEVE_REVIEW?.[record.id];
      const height = [192, 208, 224].includes(custom?.height) ? custom.height : 224;
      if (custom?.fill !== 'solid') {
        if (!paintPattern(context, record.id, width, posterHeight)) {
          const material = localImage(fieldAsset);
          if (material) {
            const scale = Math.max(width / material.size.width, posterHeight / material.size.height);
            context.drawImageInRect(material, new Rect(0, 0, material.size.width * scale, material.size.height * scale));
          }
        }
      }
      // Keep the title row above the original sleeve and its printed footer above the date.
      const sleeveHeight = height - 28;
      drawSleeve(context, image, width, sleeveHeight, width / 2, 240 - sleeveHeight);
    } else {
      const scale = Math.max(width / image.size.width, posterHeight / image.size.height);
      const w = image.size.width * scale, h = image.size.height * scale;
      context.drawImageInRect(image, new Rect((width - w) / 2, (posterHeight - h) / 2, w, h));
    }
    return context.getImage();
  }
  const field = wide && localImage(fieldAsset);
  if (field && image.size.width / image.size.height <= 1.25) {
    const coverWidth = image.size.width * posterHeight / image.size.height;
    const seam = width - coverWidth;
    const end = seam + posterHeight / 8;
    const fieldWidth = Math.max(end, field.size.width * posterHeight / field.size.height);
    context.drawImageInRect(image, new Rect(seam, 0, coverWidth, posterHeight));
    context.drawImageInRect(field, new Rect(end - fieldWidth, 0, fieldWidth, posterHeight));
    return context.getImage();
  }
  const patterned = paintPattern(context, record.id, width, posterHeight);

  if (wide && !patterned) {
    const rightColumn = Math.min(width * .51, posterHeight * image.size.width / image.size.height);
    drawSleeve(context, image, rightColumn, posterHeight, width - rightColumn / 2, 0);
    return context.getImage();
  }
  const heightLimit = wide ? 240 : 158;
  const scale = Math.min((wide ? 280 : 222) / image.size.width, heightLimit / image.size.height);
  const coverWidth = image.size.width * scale;
  const coverHeight = image.size.height * scale;
  const x = (wide ? width * .75 : width / 2) - coverWidth / 2;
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
      return { image: centeredCover(record, image, background, wide), ink, wideArt: image.size.width / image.size.height > 1.25 && (Boolean(fields['./artwork/journey-fields/' + record.id + '.jpg']) || !coverPatterns[record.id]) };
    }
  }
  const image = wide && localImage(defaultArtwork);
  if (image) return { image };
}
