export type GraphicCover = { source: string; background: string; ink: string };

const sources = import.meta.glob<string>('../assets/cover-graphics/*.svg', { eager: true, import: 'default', query: '?url' });
// These covers are primarily lettering or emblems. The colors are sampled from the original assets.
const designs: Readonly<Record<string, readonly [string, string, string]>> = {
  "itzy-born-to-be": ["itzy-born-to-be", "#1e0d0c", "#e8655c"],
  "itzy-tunnel-vision": ["itzy-tunnel-vision", "#393735", "#bdbab8"],
  "itzy-boys-like-you": ["itzy-boys-like-you", "#010002", "#f7f8f7"],
  "itzy-girls-will-be-girls": ["itzy-girls-will-be-girls", "#a2b8b9", "#0c0e0e"],
  "seventeen-17-carat": ["seventeen-17-carat", "#a1a2a9", "#0d1f79"],
  "seventeen-debut": ["seventeen-17-carat", "#a1a2a9", "#0d1f79"],
  "seventeen-semicolon": ["seventeen-semicolon", "#000000", "#f6e9d9"],
  "seventeen-face-the-sun": ["seventeen-face-the-sun", "#eaeaea", "#020202"],
  "seventeen-fml": ["seventeen-fml", "#bbbbbb", "#3b3b3b"],
  "seventeen-happy-burstday": ["seventeen-happy-burstday", "#030303", "#f6f6f6"],
  "blackpink-square-one": ["blackpink-square-one", "#f4a7b9", "#000000"],
  "blackpink-square-two": ["blackpink-square-two", "#151515", "#fbe3e9"],
  "blackpink-square-up": ["blackpink-square-up", "#ed98a9", "#201a1b"],
  "blackpink-the-album": ["blackpink-the-album", "#140a0e", "#f9a1b6"],
  "blackpink-pink-venom": ["blackpink-pink-venom", "#000000", "#d47590"],
  "blackpink-born-pink": ["blackpink-born-pink", "#e8e8e8", "#814657"],
  "blackpink-deadline": ["blackpink-deadline", "#000000", "#e69fb1"],
  "blackpink-jump": ["blackpink-jump", "#010101", "#fffcfd"],
  "between": ["between", "#ecd3b8", "#232323"],
};

export const graphicCovers: Readonly<Partial<Record<string, GraphicCover>>> = Object.fromEntries(
  Object.entries(designs).map(([id, [file, background, ink]]) =>
    [id, { source: sources['../assets/cover-graphics/' + file + '.svg'], background, ink }])
);
