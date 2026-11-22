import { useId } from 'react';

function dotScreen(diagonal: boolean) {
  const size = 16;
  const cells = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const center = dx * dx + dy * dy;
      const corner = (0.5 - Math.abs(dx)) ** 2 + (0.5 - Math.abs(dy)) ** 2;
      // Adding centers at the tile corners rotates the dot lattice by 45 degrees.
      const squaredDistance = diagonal ? 2 * Math.min(center, corner) : center;
      const shade = Math.round(255 * Math.min(1, Math.PI * squaredDistance));
      cells.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="rgb(${shade},${shade},${shade})"/>`);
    }
  }
  return 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${cells.join('')}</svg>`
  );
}

const pinkScreen = dotScreen(false);
const indigoScreen = dotScreen(true);

function InkPlate({ name, screen, pitch, color, coverage }: {
  name: string; screen: string; pitch: number; color: string; coverage: string;
}) {
  // Compare luminance-derived ink coverage with the screen threshold at each pixel.
  return <>
    <feImage href={screen} x="0" y="0" width={pitch} height={pitch} preserveAspectRatio="none" result={name + '-cell'}/>
    <feTile in={name + '-cell'} result={name + '-screen'}/>
    <feColorMatrix in={name + '-screen'} type="matrix"
      values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result={name + '-threshold'}/>
    <feComponentTransfer in="luminance" result={name + '-coverage'}>
      <feFuncA type="table" tableValues={coverage}/>
    </feComponentTransfer>
    <feComposite in={name + '-coverage'} in2={name + '-threshold'} operator="arithmetic" k2="1" k3="-1" k4="0.5"/>
    <feComponentTransfer result={name + '-dots'}>
      <feFuncA type="discrete" tableValues="0 1"/>
    </feComponentTransfer>
    <feFlood floodColor={color}/>
    <feComposite in2={name + '-dots'} operator="in" result={name}/>
  </>;
}

export default function HistoryArtwork({ source }: { source: string }) {
  const filter = useId();
  return <div className="cover-artwork" aria-hidden="true">
    <svg className="cover-print-defs" width="0" height="0" focusable="false">
      <defs>
        <filter id={filter} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .2126 .7152 .0722 0 0" result="luminance"/>
          <InkPlate name="pink" screen={pinkScreen} pitch={5} color="var(--poster-pink)" coverage=".89 .76 .59 .33 0"/>
          <InkPlate name="indigo" screen={indigoScreen} pitch={7} color="var(--poster-indigo)" coverage=".94 .65 .32 .13 0"/>
          <feFlood floodColor="var(--poster-paper)" result="paper"/>
          <feBlend in="pink" in2="paper" mode="multiply" result="pink-print"/>
          <feBlend in="indigo" in2="pink-print" mode="multiply"/>
        </filter>
      </defs>
    </svg>
    <img src={source} alt="" referrerPolicy="no-referrer" style={{ filter: 'url(#' + filter + ')' }}/>
  </div>;
}
