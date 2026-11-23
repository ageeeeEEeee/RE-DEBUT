/* global Color, Data, DrawContext, FileManager, Image, Rect, Request, Size */
import { coverDesigns, coverPatterns, defaultCoverDesign } from '../data/cover-designs';
import { bundledCover, coverPatternAsset } from '../data/cover-assets';
import defaultArtwork from './artwork/default-medium.jpg?inline';
import shadowArtwork from './artwork/cover-shadow.png?inline';

const posterHeight = 316;
const mediumWidth = 676;

function decodeAsset(source) {
  if (source) return Image.fromData(Data.fromBase64String(source.split(',')[1]));
}

async function loadCover(source) {
  const bundled = decodeAsset(bundledCover(source));
  if (bundled) return bundled;

  const files = FileManager.local();
  const cache = files.joinPath(files.documentsDirectory(), 're-debut-original-cover-v2.json');
  try {
    if (files.fileExists(cache)) {
      const saved = JSON.parse(files.readString(cache));
      const cached = saved.source === source && Image.fromData(Data.fromBase64String(saved.image));
      if (cached) return cached;
    }
  } catch {
    // Refresh an unreadable cache from the original source.
  }

  try {
    const request = new Request(source);
    request.timeoutInterval = 3;
    const image = await request.loadImage();
    if (!image) return;
    try {
      files.writeString(cache, JSON.stringify({ source, image: Data.fromJPEG(image).toBase64String() }));
    } catch {
      // A cache write failure still leaves the downloaded cover available.
    }
    return image;
  } catch {
    return undefined;
  }
}

function paintPattern(context, id, width, height) {
  const pattern = coverPatterns[id];
  const image = pattern && decodeAsset(coverPatternAsset(id));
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
  const patterned = paintPattern(context, record.id, width, posterHeight);

  const heightLimit = wide ? 188 : 158;
  const scale = Math.min((wide ? 368 : 222) / image.size.width, heightLimit / image.size.height);
  const coverWidth = image.size.width * scale;
  const coverHeight = image.size.height * scale;
  const x = (width - coverWidth) / 2;
  const y = (posterHeight - coverHeight) / 2 - (wide ? 8 : 18);
  const shadow = patterned && decodeAsset(shadowArtwork);
  if (shadow) {
    const padding = wide ? 23 : 18;
    context.drawImageInRect(shadow, new Rect(x - padding, y - padding, coverWidth + padding * 2, coverHeight + padding * 2));
  }
  context.drawImageInRect(image, new Rect(x, y, coverWidth, coverHeight));
  return context.getImage();
}

export async function widgetPoster(record, wide) {
  if (record?.artwork) {
    const image = await loadCover(record.artwork);
    if (image) {
      const [background, ink] = coverDesigns[record.id] ?? defaultCoverDesign;
      return { image: centeredCover(record, image, background, wide), ink };
    }
  }
  const image = wide && decodeAsset(defaultArtwork);
  if (image) return { image };
}
