// R/G encode the horizontal/vertical offset of the sampled text pixel. The
// neutral field extends outside the lens; the rounded rim bends more sharply
// than the lightly magnifying centre. Generate only when its dimensions change.
export function displacementTexture(width: number, height: number, cornerRadius = 14) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return '';
  const pixels = context.createImageData(width, height);
  const radius = Math.min(cornerRadius, width / 2, height / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + .5 - width / 2;
      const dy = y + .5 - height / 2;
      const qx = Math.abs(dx) - width / 2 + radius;
      const qy = Math.abs(dy) - height / 2 + radius;
      const cx = Math.max(qx, 0), cy = Math.max(qy, 0);
      const length = Math.hypot(cx, cy);
      const depth = radius - length - Math.min(Math.max(qx, qy), 0);
      const inside = Math.max(0, Math.min(1, depth));
      const edge = Math.sin(Math.PI * Math.max(0, Math.min(1, depth / 10))) * 4;
      const nx = length ? cx / length : Number(qx > qy);
      const ny = length ? cy / length : Number(qy >= qx);
      const offsetX = -inside * (Math.sign(dx) * edge * nx + Math.tanh(dx / 65) * 3.6);
      const offsetY = -inside * (Math.sign(dy) * edge * ny + dy * .09);
      const i = 4 * (y * width + x);
      pixels.data[i] = 128 + offsetX * 255 / 18;
      pixels.data[i + 1] = 128 + offsetY * 255 / 18;
      pixels.data[i + 2] = 128;
      pixels.data[i + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}
