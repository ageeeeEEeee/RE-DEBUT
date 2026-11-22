/* global Color, Data, DrawContext, FileManager, Image, Rect, Request, Size, WebView, document */
import { eventsBetween, groups, latestIllustratedRecord } from '../data/catalog.ts';
import { graphicDesigns } from '../data/graphic-covers';
import { solidBackgroundCovers } from '../data/solid-background-covers';
import { dotThreshold, halftone } from '../domain/halftone.ts';

const posterHeight = 316;
const mediumWidth = 676;
const widgetArtwork = import.meta.glob('./artwork/*.{jpg,png}', { eager: true, import: 'default', query: '?inline' });
const debutSources = new Map();
for (const group of groups) {
  const source = latestIllustratedRecord(eventsBetween(group.debut, group.debut, group.id))?.artwork;
  if (source) debutSources.set(source, group.id);
}

function embeddedImage(file) {
  const data = widgetArtwork['./artwork/' + file];
  if (data) return Image.fromData(Data.fromBase64String(data.split(',')[1]));
}

function squareCover(image) {
  const context = new DrawContext();
  context.size = new Size(posterHeight, posterHeight);
  const scale = Math.max(posterHeight / image.size.width, posterHeight / image.size.height);
  const width = image.size.width * scale;
  const height = image.size.height * scale;
  context.drawImageInRect(image, new Rect((posterHeight - width) / 2, (posterHeight - height) / 2, width, height));

  // Shade the edges where the labels sit, keeping the center of the cover in its original colors.
  for (let y = 0; y < posterHeight; y++) {
    const shade = Math.min(1, Math.max((66 - y) / 32, (92 - (posterHeight - 1 - y)) / 33));
    if (shade <= 0) continue;
    context.setFillColor(new Color('#000000', shade * .76));
    context.fillRect(new Rect(0, y, posterHeight, 1));
  }
  return context.getImage();
}

function sideCover(image, background) {
  const context = new DrawContext();
  context.size = new Size(mediumWidth, posterHeight);
  context.setFillColor(new Color(background));
  context.fillRect(new Rect(0, 0, mediumWidth, posterHeight));
  const scale = Math.min(292 / image.size.width, 230 / image.size.height);
  const width = image.size.width * scale;
  const height = image.size.height * scale;
  context.drawImageInRect(image, new Rect(504 - width / 2, 140 - height / 2, width, height));
  return context.getImage();
}

function readablePoster(image) {
  const width = mediumWidth;
  const height = posterHeight;
  const context = new DrawContext();
  context.size = new Size(width, height);
  const scale = Math.max(width / image.size.width, height / image.size.height);
  const imageWidth = image.size.width * scale;
  const imageHeight = image.size.height * scale;
  context.drawImageInRect(image, new Rect((width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight));

  // Fade the ink near the edges where the separate, unboxed labels sit.
  for (let y = 0; y < height; y++) {
    const top = (66 - y) / 31;
    const bottom = (104 - (height - 1 - y)) / 40;
    const amount = Math.min(1, Math.max(top, bottom));
    if (amount <= 0) continue;
    const alpha = .89 * amount * amount * (3 - 2 * amount);
    context.setFillColor(new Color(halftone.paper, alpha));
    context.fillRect(new Rect(0, y, width, 1));
  }
  return context.getImage();
}

// This function runs in the WebView after the inlined photo has decoded.
function printPhoto(width, height, video, inks, threshold) {
  const source = document.querySelector('img');
  if (!source.naturalWidth) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const padded = video && source.naturalWidth * 3 === source.naturalHeight * 4;
  const photoHeight = source.naturalHeight * (padded ? .75 : 1);
  const photoTop = (source.naturalHeight - photoHeight) / 2;
  // Extend the clean edge of a letterboxed frame so the group label sits above the portraits.
  const headroom = padded ? Math.round(height * .15) : 0;
  const scale = Math.max(width / source.naturalWidth, (height - headroom) / photoHeight);
  const cropWidth = width / scale;
  const cropHeight = (height - headroom) / scale;
  const left = (source.naturalWidth - cropWidth) * (video ? .54 : .5);
  const top = photoTop + (photoHeight - cropHeight) * (video ? 0 : .66);
  if (headroom) {
    context.drawImage(source, left, top, cropWidth, 1, 0, 0, width, headroom);
  }
  context.drawImage(source, left, top, cropWidth, cropHeight, 0, headroom, width, height - headroom);

  const pixels = context.getImageData(0, 0, width, height);
  const rgb = hex => [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
  const paper = rgb(inks.paper);
  const makePlate = (ink, diagonal) => {
    const pitch = ink.pitch;
    const screen = Array.from({ length: pitch * pitch }, (_, cell) =>
      threshold((cell % pitch + .5) / pitch, (Math.floor(cell / pitch) + .5) / pitch, diagonal));
    const coverage = Array.from({ length: 256 }, (_, luma) => {
      const position = luma / 255 * (ink.coverage.length - 1);
      const left = Math.floor(position);
      const right = Math.min(left + 1, ink.coverage.length - 1);
      return ink.coverage[left] + (ink.coverage[right] - ink.coverage[left]) * (position - left);
    });
    return { pitch, screen, coverage, channels: rgb(ink.color).map(value => value / 255) };
  };
  const pink = makePlate(inks.pink, false);
  const indigo = makePlate(inks.indigo, true);
  const inkAt = (plate, x, y, luma) => {
    const cell = (y % plate.pitch) * plate.pitch + x % plate.pitch;
    // Soften the edge by one raster pixel to keep the fine dots smooth at 2×.
    return Math.max(0, Math.min(1, (plate.coverage[luma] - plate.screen[cell]) * 6 + .5));
  };
  for (let y = 0, offset = 0; y < height; y++) {
    for (let x = 0; x < width; x++, offset += 4) {
      const luma = Math.round(pixels.data[offset] * .2126 + pixels.data[offset + 1] * .7152 +
        pixels.data[offset + 2] * .0722);
      const pinkInk = inkAt(pink, x, y, luma);
      const indigoInk = inkAt(indigo, x, y, luma);
      for (let channel = 0; channel < 3; channel++) {
        pixels.data[offset + channel] = paper[channel] *
          (1 - pinkInk * (1 - pink.channels[channel])) *
          (1 - indigoInk * (1 - indigo.channels[channel]));
      }
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/png').split(',')[1];
}

async function downloadArtwork(source) {
  try {
    const request = new Request(source);
    request.timeoutInterval = 3;
    return await request.loadImage();
  } catch {
    return undefined;
  }
}

async function downloadedPoster(source) {
  const files = FileManager.local();
  const cache = files.joinPath(files.documentsDirectory(), 're-debut-poster-v1-medium.json');
  try {
    if (files.fileExists(cache)) {
      const saved = JSON.parse(files.readString(cache));
      if (saved.source === source) {
        const cachedImage = Image.fromData(Data.fromBase64String(saved.png));
        if (cachedImage) return cachedImage;
      }
    }
  } catch {
    // Recreate a missing or damaged cache entry from its original artwork.
  }

  const image = await downloadArtwork(source);
  if (!image) return;
  try {
    const jpeg = Data.fromJPEG(image).toBase64String();
    const web = new WebView();
    await web.loadHTML('<img src="data:image/jpeg;base64,' + jpeg + '">');
    const args = [mediumWidth, posterHeight, source.startsWith('https://i.ytimg.com/'), halftone];
    const png = await web.evaluateJavaScript(
      '(' + printPhoto.toString() + ')(...' + JSON.stringify(args) + ', ' + dotThreshold.toString() + ')');
    if (!png) return image;
    const poster = Image.fromData(Data.fromBase64String(png));
    if (poster) {
      try { files.writeString(cache, JSON.stringify({ source, png })); }
      catch { /* The image can still be displayed when caching fails. */ }
    }
    return poster ?? image;
  } catch {
    return image;
  }
}

async function recordPoster(record, wide) {
  if (!record) return;
  const { id, artwork } = record;
  if (wide && graphicDesigns[id]) {
    const [file, background, ink] = graphicDesigns[id];
    const image = embeddedImage(file + '-graphic.png');
    if (image) return { image: sideCover(image, background), ink };
  }
  if (!artwork) return;
  const debut = debutSources.get(artwork);
  const solid = wide && solidBackgroundCovers[id];
  if (!wide || solid) {
    const image = (debut && embeddedImage(debut + '-cover.jpg')) || await downloadArtwork(artwork);
    if (image) {
      return solid ? { image: sideCover(image, solid.background), ink: solid.ink } :
        { image: squareCover(image), ink: '#ffffff' };
    }
    return;
  }
  const bundled = debut && embeddedImage(debut + '-medium.jpg');
  if (bundled) return { image: bundled };
  const image = await downloadedPoster(artwork);
  if (image) return { image: readablePoster(image) };
}

export async function widgetPoster(record, wide) {
  const poster = await recordPoster(record, wide);
  if (poster || !wide) return poster;
  const image = embeddedImage('default-medium.jpg');
  if (image) return { image };
}
