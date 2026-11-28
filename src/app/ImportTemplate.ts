import { canvasBlob, canvasOf } from './ImportPoster.ts';
import { templateZip } from './ImportZip.ts';
import { templateCSV } from './ImportManifest.ts';

export async function makeImportTemplate() {
  const files = [{ name: 'records.csv', data: new TextEncoder().encode(templateCSV) }];
  for (const title of ['First Light', 'Parallel', 'Ink Study', 'Blue Hour']) {
    const canvas = canvasOf(440, title === 'Blue Hour' ? 510 : 440);
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = title === 'Parallel' ? '#d2ebcc' : '#f3a59f'; ctx.fillRect(0, 0, w, h);
    if (title === 'First Light') {
      ctx.fillStyle = '#a32b30'; ctx.beginPath(); ctx.arc(223, 200, 70, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#fbd0b2'; ctx.beginPath(); ctx.arc(251, 182, 54, 0, 2 * Math.PI); ctx.fill();
    } else if (title === 'Parallel') {
      ctx.strokeStyle = '#427464'; ctx.lineWidth = 6;
      for (let x = -w; x < w * 2; x += 22) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h * .5, h); ctx.stroke();
      }
      ctx.fillStyle = '#d2ebcc'; ctx.fillRect(w * .24, h * .37, w * .52, h * .24);
    } else if (title === 'Ink Study') {
      ctx.fillStyle = '#e9ada3'; ctx.fillRect(0, 0, w, h);
      for (const [x,y,r,color] of [[47,112,157,'#4f3f8dda'],[288,39,303,'#d34f64dd'],
        [400,274,146,'#116a72bb'],[175,351,160,'#e99b39f0'],[312,193,96,'#6416639c']] as const) {
        const field = ctx.createRadialGradient(x,y,0,x,y,r);
        field.addColorStop(0,color); field.addColorStop(1,color.slice(0,7)+'00');
        ctx.fillStyle = field; ctx.fillRect(0,0,w,h);
      }
    } else {
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, '#42476a'); gradient.addColorStop(.45, '#b8a4ac'); gradient.addColorStop(1, '#d4b4a1');
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe9c4'; ctx.beginPath(); ctx.arc(310, 154, 48, 0, 2 * Math.PI); ctx.fill();
      for (let layer = 0; layer < 5; layer++) {
        ctx.fillStyle = ['#777e91','#686e88','#474d6b','#343951','#1f293f'][layer];
        ctx.beginPath(); ctx.moveTo(0,h);
        for (let x = 0; x <= w; x++) ctx.lineTo(x, h * (.42 + .105 * layer) +
          h * .055 * Math.cos(x / 87 + 1.9 * layer) + h * .054 * Math.sin(x / 54 + layer));
        ctx.lineTo(w,h); ctx.closePath(); ctx.fill();
      }
    }
    ctx.textAlign = 'center'; ctx.fillStyle = ['Blue Hour', 'Ink Study'].includes(title) ? '#fff4dd' : '#293a37';
    ctx.font = 'italic 45px Georgia, serif'; ctx.fillText(title, w / 2, title === 'Parallel' ? h * .54 : h * .81);
    const blob = await canvasBlob(canvas);
    files.push({ name: 'images/' + title.toLowerCase().replace(' ', '-') + '.png', data: new Uint8Array(await blob.arrayBuffer()) });
  }
  return templateZip(files);
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
