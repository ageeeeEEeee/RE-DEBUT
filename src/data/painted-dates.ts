import design from '../assets/fonts/cover-dates/painted-glyphs.json';

type Atlas = {
  em: number;
  width: number;
  height: number;
  glyphHeight: number;
  shadow?: string;
  palettes: Record<string, number[]>[];
};

const atlases: Readonly<Partial<Record<string, Atlas>>> = design.atlases;
const aliases: Readonly<Partial<Record<string, string>>> = design.aliases;
const images = import.meta.glob<string>('../assets/fonts/cover-dates/painted/*.png', {
  eager: true, import: 'default', query: '?url',
});

export function paintedDate(id: string) {
  const key = aliases[id] ?? id;
  const atlas = atlases[key];
  const image = images['../assets/fonts/cover-dates/painted/' + key + '.png'];
  if (atlas && image) return { ...atlas, image };
}

export type PaintedDate = NonNullable<ReturnType<typeof paintedDate>>;
