import type { CSSProperties } from 'react';
import type { PaintedDate } from '../data/painted-dates';

export default function PaintedDateLine({ value, paint, alternate = false, divider = false }: {
  value: string;
  paint: PaintedDate;
  alternate?: boolean;
  divider?: boolean;
}) {
  const { em, image, width, height, glyphHeight, palettes, shadow } = paint;
  const glyphs = palettes[alternate ? 1 : 0] ?? palettes[0];
  const characters = value + (divider ? '.' : '');
  const style = {
    '--date-atlas': 'url("' + image + '")',
    '--date-atlas-size': width / em + 'em ' + height / em + 'em',
    '--date-ink-shadow': shadow ? 'drop-shadow(0 .034em .022em ' + shadow + ')' : undefined,
  } as CSSProperties;
  return <span className="painted-date-line" style={style}>
    <b className="painted-date-label">{value}</b>
    {Array.from(characters, (char, index) => {
      const [x, y, advance] = glyphs[char];
      return <i key={index} className={divider && index === value.length ? 'painted-date-divider' : undefined} aria-hidden="true" style={{
        width: advance / em + 'em',
        height: glyphHeight / em + 'em',
        backgroundPosition: (-x / em) + 'em ' + (-y / em) + 'em',
      }}/>;
    })}
  </span>;
}
