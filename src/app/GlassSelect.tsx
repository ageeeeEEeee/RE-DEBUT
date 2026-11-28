import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import GroupMark from './GroupMark';
import { displacementTexture } from './displacementTexture';
import '../styles/optics.css';

type Option = { value: string; label: string };
type Props = { label: string; value: string; options: Option[]; onChange: (value: string) => void; groupMarks?: boolean };

export default function GlassSelect({ label, value, options, onChange, groupMarks }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const normalMap = useRef<SVGFEImageElement>(null);
  const position = useRef<number | null>(null);
  const texture = useRef({ width: 0, height: 0, url: '' });
  const [still, setStill] = useState(false);
  const typed = useRef({ text: '', time: 0 });
  const current = Math.max(0, options.findIndex(option => option.value === value));
  const [open, setOpen] = useState(false);
  const [active, highlight] = useState(current);
  const [above, setAbove] = useState(false);
  const [limit, setLimit] = useState(320);

  function place() {
    if (!root.current) return;
    const rect = root.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const up = below < Math.min(265, options.length * 42 + 12) && rect.top > below;
    setAbove(up);
    setLimit(Math.max(52, Math.min(up ? rect.top - 12 : below, 360)));
  }

  function expand(index: number) {
    place();
    highlight(index);
    setOpen(true);
  }
  function pick(index: number) {
    setOpen(false);
    onChange(options[index].value);
  }

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const reposition = (event: Event) => { if (event.target !== list.current) place(); };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, options.length]);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce), (prefers-contrast: more), (prefers-reduced-transparency: reduce), (forced-colors: active)');
    const sync = () => setStill(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    const box = list.current;
    const option = ink.current?.children[active] as HTMLElement | undefined;
    if (!open || !box || !option) return;
    const top = option.offsetTop + (ink.current?.parentElement?.offsetTop ?? 0);
    const bottom = top + option.offsetHeight;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  }, [active, open, limit]);

  useLayoutEffect(() => {
    const map = normalMap.current, overlay = lens.current, layer = ink.current;
    const row = layer?.children[active] as HTMLElement | undefined;
    if (!open || !map || !overlay || !layer || !row) {
      position.current = null;
      return;
    }
    let frame = 0;
    function paint(y: number) {
      position.current = y;
      map!.setAttribute('y', String(y));
      overlay!.style.transform = 'translateY(' + y + 'px)';
    }
    function align() {
      cancelAnimationFrame(frame);
      const w = row!.offsetWidth, h = row!.offsetHeight;
      if (!w || !h) return;
      const target = row!.offsetTop;
      overlay!.style.height = h + 'px';
      if (!still) {
        if (texture.current.width !== w || texture.current.height !== h) {
          texture.current = { width: w, height: h, url: displacementTexture(w, h) };
        }
        map!.setAttribute('width', String(w));
        map!.setAttribute('height', String(h));
        if (map!.getAttribute('href') !== texture.current.url) {
          map!.setAttribute('href', texture.current.url);
        }
      }
      const from = position.current;
      if (from === null || still || Math.abs(target - from) < .25) { paint(target); return; }
      const started = performance.now();
      function travel(now: number) {
        const t = Math.min(1, (now - started) / 215);
        paint(target + (from! - target) * (1 - t) ** 3);
        if (t < 1) frame = requestAnimationFrame(travel);
      }
      frame = requestAnimationFrame(travel);
    }
    align();
    const observer = new ResizeObserver(entries => {
      if (Math.round(entries[0].contentRect.width) !== texture.current.width) align();
    });
    observer.observe(layer);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [active, open, still]);

  function keydown(event: KeyboardEvent<HTMLButtonElement>) {
    const base = open ? active : current;
    let next = base;
    switch (event.key) {
      case 'ArrowDown': next = Math.min(options.length - 1, base + 1); break;
      case 'ArrowUp': next = Math.max(0, base - 1); break;
      case 'Home': next = 0; break;
      case 'End': next = options.length - 1; break;
      case 'Enter': case ' ':
        event.preventDefault();
        if (open) pick(active); else expand(current);
        return;
      case 'Escape': if (open) { event.preventDefault(); setOpen(false); } return;
      case 'Tab': setOpen(false); return;
      default: {
        if (event.key.length !== 1 || event.altKey || event.ctrlKey || event.metaKey) return;
        const now = Date.now();
        const prefix = (now - typed.current.time < 650 ? typed.current.text : '') + event.key.toLowerCase();
        typed.current = { text: prefix, time: now };
        next = options.findIndex(option => option.label.toLowerCase().startsWith(prefix));
        if (next < 0) return;
      }
    }
    event.preventDefault();
    if (open) highlight(next); else expand(next);
  }

  return <div ref={root} className="glass-select" data-open={open} data-above={above}>
    <div className="glass-shell">
      <button type="button" role="combobox" aria-label={label} aria-controls={id} aria-expanded={open}
        aria-haspopup="listbox" aria-activedescendant={open ? id + '-' + active : undefined}
        className="glass-trigger" onKeyDown={keydown} onBlur={() => setOpen(false)}
        onClick={() => open ? setOpen(false) : expand(current)}>
        {groupMarks && <GroupMark groupId={value}/>}
        <span>{options[current]?.label}</span><ChevronDown size={16} aria-hidden="true"/>
      </button>
      <div className="glass-fold" inert={!open} aria-hidden={!open}>
        <div className="glass-clip">
          <div role="listbox" aria-label={label} id={id} ref={list} className="glass-list" style={{maxHeight:limit}}>
            <div className="optics-stage" role="presentation">
            <div aria-hidden="true" className="optics-lens" ref={lens}/>
            <div role="presentation" className="optics-ink" ref={ink}
              style={open && !still ? {filter:'url("#' + id + '-optics")'} : undefined}>
            {options.map((option, index) =>
              <div role="option" aria-selected={value === option.value} key={option.value} id={id + '-' + index}
                data-active={open && index === active}
                onPointerMove={event => { if (event.pointerType !== 'touch' && (event.movementX || event.movementY)) highlight(index); }}
                onPointerDown={event => { if (event.pointerType === 'touch') highlight(index); }}
                onMouseDown={event => event.preventDefault()} onClick={() => pick(index)}>
                <span>{option.label}</span>{value === option.value && <Check size={15} aria-hidden="true"/>}
              </div>)}
            </div></div>
          </div>
        </div>
      </div>
    </div>
    <svg width="0" height="0" className="optics-definitions" aria-hidden="true" focusable="false">
      <defs>
        <filter id={id + '-optics'} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feFlood floodColor="#808080" result="flat"/>
          <feImage ref={normalMap} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="curved"/>
          <feComposite in="curved" in2="flat" operator="over" result="displacement"/>
          <feDisplacementMap in="SourceGraphic" in2="displacement" scale="18" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
    </svg>
  </div>;
}
