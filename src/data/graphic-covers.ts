export type GraphicCover = { source: string; background: string; ink: string };

const sources = import.meta.glob<string>('../assets/cover-graphics/*.svg', { eager: true, import: 'default', query: '?url' });
// These covers are primarily lettering or emblems. The colors are sampled from the original assets.
export const graphicDesigns: Readonly<Partial<Record<string, readonly [string, string, string]>>> = {
  "itzy-born-to-be": ["itzy-born-to-be", "#1e0d0c", "#e8655c"],
  "itzy-tunnel-vision": ["itzy-tunnel-vision", "#393735", "#bdbab8"],
  "itzy-boys-like-you": ["itzy-boys-like-you", "#010002", "#f7f8f7"],
  "seventeen-17-carat": ["seventeen-17-carat", "#a1a2a9", "#0d1f79"],
  "seventeen-debut": ["seventeen-17-carat", "#a1a2a9", "#0d1f79"],
  "seventeen-semicolon": ["seventeen-semicolon", "#000000", "#f6e9d9"],
  "seventeen-face-the-sun": ["seventeen-face-the-sun", "#eaeaea", "#020202"],
  "seventeen-fml": ["seventeen-fml", "#bbbbbb", "#3b3b3b"],
  "seventeen-happy-burstday": ["seventeen-happy-burstday", "#030303", "#f6f6f6"],
  "blackpink-deadline": ["blackpink-deadline", "#000000", "#e69fb1"],
  "blackpink-jump": ["blackpink-jump", "#010101", "#fffcfd"],
  "izna-sign": ["izna-sign", "#fbfbfb", "#020101"],
  "izna-not-just-pretty": ["izna-not-just-pretty", "#ef3d0d", "#000000"],
};

export function graphicCover(id: string): GraphicCover | undefined {
  const design = graphicDesigns[id];
  if (!design) return;
  const [file, background, ink] = design;
  return { source: sources['../assets/cover-graphics/' + file + '.svg'], background, ink };
}
