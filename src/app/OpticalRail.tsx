import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

import { displacementTexture } from './displacementTexture';

export default function OpticalRail({ children, className, label, active, navigation = false }: {
  children: ReactNode; className: string; label: string; active: number; navigation?: boolean
}) {
  const root = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const field = useRef<SVGFEImageElement>(null);
  const filter = useRef<SVGFilterElement>(null);
  const refraction = useRef<SVGFEDisplacementMapElement>(null);
  const id = 'refraction-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const selected = useRef(active);
  const sync = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const host = root.current!, row = plane.current!, glass = lens.current!, map = field.current!;
    const controls = Array.from(row.children) as HTMLElement[];
    const calm = window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-reduced-transparency: reduce)');
    const phone = window.matchMedia('(max-width: 690px)');
    let x = 0, y = 0, tx = 0, ty = 0, frame = 0, width = 0, height = 0;
    let pointer: {id:number; x:number; y:number; dragged:boolean} | null = null;
    let suppressClick = false;
    function paint() {
      glass.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      map.setAttribute('x', String(x));
      map.setAttribute('y', String(y));
    }
    function tick() {
      frame = 0;
      x += (tx-x)*.31; y += (ty-y)*.31;
      if (Math.abs(tx-x)+Math.abs(ty-y)<.25) { x=tx; y=ty; }
      else frame=requestAnimationFrame(tick);
      host.toggleAttribute('data-travelling', Boolean(frame));
      paint();
    }
    function move(left:number,top:number,jump=false) {
      tx=left;ty=top;
      if (jump || calm.matches) {cancelAnimationFrame(frame);frame=0;x=tx;y=ty;host.removeAttribute('data-travelling');paint();}
      else if (!frame) frame=requestAnimationFrame(tick);
    }
    function aim(i:number,jump=false) {
      const target=controls[i]; if (!target) return;
      const w=target.offsetWidth,h=target.offsetHeight;
      if (w!==width || h!==height) {
        width=w;height=h;glass.style.width=w+'px';glass.style.height=h+'px';
        map.setAttribute('width',String(w));map.setAttribute('height',String(h));
        map.setAttribute('href',displacementTexture(w,h,18));
      }
      move(target.offsetLeft,target.offsetTop,jump);
    }
    function measure() {
      refraction.current?.setAttribute('scale', phone.matches ? '7' : '18');
      filter.current?.setAttribute('width',String(row.clientWidth));
      filter.current?.setAttribute('height',String(row.clientHeight));
      aim(selected.current,true);
    }
    const nearest=(event:PointerEvent) => {
      const r=row.getBoundingClientRect();
      return controls.map(el=>Math.hypot(event.clientX-r.left-el.offsetLeft-el.offsetWidth/2,event.clientY-r.top-el.offsetTop-el.offsetHeight/2))
        .reduce((best,value,i,dist)=>value<dist[best]?i:best,0);
    };
    function onMove(event:PointerEvent) {
      if (pointer && event.pointerId===pointer.id) {
        if (!pointer.dragged && Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<5) return;
        if (!pointer.dragged) {pointer.dragged=true;row.setPointerCapture(pointer.id);}
        const rect=row.getBoundingClientRect();
        move(Math.max(0,Math.min(row.clientWidth-width,event.clientX-rect.left-width/2)),
          Math.max(0,Math.min(row.clientHeight-height,event.clientY-rect.top-height/2)));
      } else if (event.pointerType!=='touch') aim(nearest(event));
    }
    const onDown=(e:PointerEvent)=>{if(e.isPrimary && e.button===0){suppressClick=false;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};}};
    const onUp=(e:PointerEvent)=>{
      if (!pointer || pointer.id!==e.pointerId) return;
      const drag=pointer.dragged;pointer=null;
      if(drag){const index=nearest(e);aim(index);controls[index].click();suppressClick=true;}
      else aim(nearest(e));
    };
    const onClick=(e:MouseEvent)=>{if(suppressClick && e.detail){e.preventDefault();e.stopPropagation();suppressClick=false;}};
    const home=()=>aim(selected.current);
    const onLost=()=>{pointer=null;home();};
    const onLeave=()=>{if(!pointer)home();};
    const onFocus=(e:FocusEvent)=>{const i=controls.indexOf(e.target as HTMLElement);if(i>=0)aim(i);};
    const ro=new ResizeObserver(measure);ro.observe(row);measure();
    phone.addEventListener('change', measure);
    sync.current=home;
    row.addEventListener('pointerdown',onDown);row.addEventListener('pointermove',onMove);
    row.addEventListener('pointerleave',onLeave);row.addEventListener('pointerup',onUp);
    row.addEventListener('pointercancel',onLost);row.addEventListener('focusin',onFocus);
    row.addEventListener('focusout',home);row.addEventListener('click',onClick,true);
    host.dataset.ready='true';
    return ()=>{ro.disconnect();cancelAnimationFrame(frame);sync.current=()=>{};
      phone.removeEventListener('change', measure);
      row.removeEventListener('pointerdown',onDown);row.removeEventListener('pointermove',onMove);
      row.removeEventListener('pointerleave',onLeave);row.removeEventListener('pointerup',onUp);row.removeEventListener('pointercancel',onLost);
      row.removeEventListener('focusin',onFocus);row.removeEventListener('focusout',home);row.removeEventListener('click',onClick,true);
    };
  }, []);
  useLayoutEffect(()=>{selected.current=active;sync.current();},[active]);
  return <div className={className+' optical-rail'} role={navigation?'navigation':'group'} aria-label={label} ref={root}>
    <svg width="0" height="0" aria-hidden="true" className="rail-filter"><defs>
      <filter ref={filter} id={id} filterUnits="userSpaceOnUse" x="0" y="0" colorInterpolationFilters="sRGB">
        <feFlood floodColor="rgb(128,128,0)" result="flat"/>
        <feImage ref={field} preserveAspectRatio="none" result="curved"/>
        <feComposite in="curved" in2="flat" operator="over" result="surface"/>
        <feDisplacementMap ref={refraction} in="SourceGraphic" in2="surface" scale="18" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs></svg>
    <div className="rail-field"><span className="rail-glass" ref={lens} aria-hidden="true"/>
      <div className="rail-plane" ref={plane} onDragStart={event => event.preventDefault()} style={{filter:'url(#'+id+')'}}>{children}</div>
    </div>
  </div>;
}
