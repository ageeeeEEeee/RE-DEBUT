export const halftone = {
  paper: '#fff5eb',
  pink: { color: '#e3408e', pitch: 5, coverage: [.89, .76, .59, .33, 0] },
  indigo: { color: '#282153', pitch: 7, coverage: [.94, .65, .32, .13, 0] }
};

export function dotThreshold(x: number, y: number, diagonal: boolean) {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const center = dx * dx + dy * dy;
  const corner = (0.5 - Math.abs(dx)) ** 2 + (0.5 - Math.abs(dy)) ** 2;
  // Adding centers at the tile corners rotates the dot lattice by 45 degrees.
  return Math.min(1, Math.PI * (diagonal ? 2 * Math.min(center, corner) : center));
}
