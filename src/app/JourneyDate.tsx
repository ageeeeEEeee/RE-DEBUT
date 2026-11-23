import { useLayoutEffect, useRef } from 'react';
import { paintedDate } from '../data/painted-dates';
import PaintedDateLine from './PaintedDateLine';

export default function JourneyDate({ date, coverId }: { date: string; coverId?: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const paint = coverId && paintedDate(coverId);
  const isPainted = Boolean(paint);
  const year = date.slice(0, 4);
  const monthDay = date.slice(5).replace('-', '.');

  useLayoutEffect(() => {
    const heading = headingRef.current!;
    const time = heading.querySelector('time')!;
    let frame = 0;
    // Store each layout separately so switching rows never reuses the other layout's size.
    function measure() {
      const style = getComputedStyle(time);
      const em = parseFloat(style.fontSize);
      if (!em) return;
      const layout = style.display === 'flex' ? 'inline' : 'stacked';
      const bounds = time.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(time);
      const ink = isPainted ? bounds : range.getBoundingClientRect();
      const bottom = Math.max(bounds.bottom, ink.bottom);
      const metrics = { width: bounds.width, height: bottom - Math.min(bounds.top, ink.top), descent: bottom - bounds.bottom };
      for (const [name, pixels] of Object.entries(metrics)) {
        const property = '--date-' + layout + '-' + name;
        const ratio = pixels / em;
        const previous = Number(heading.style.getPropertyValue(property));
        if (!heading.style.getPropertyValue(property) || Math.abs(ratio - previous) > .015) {
          heading.style.setProperty(property, ratio.toFixed(3));
        }
      }
    }
    measure();
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(time);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      heading.removeAttribute('style');
    };
  }, [date, coverId, isPainted]);

  return <h1 ref={headingRef} className={'date-heading' + (paint ? ' date-heading--painted' : '')}
    aria-label={year + '.' + monthDay}>
    <time dateTime={date}>{paint ? <>
      <PaintedDateLine value={year} paint={paint} divider/>
      <PaintedDateLine value={monthDay} paint={paint} alternate/>
    </> : <><span>{year}</span><span>{monthDay}</span></>}</time>
  </h1>;
}
