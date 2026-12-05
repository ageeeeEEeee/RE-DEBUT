/** Measurements on crop locations. Coordinates use the original image's proportions. */
export const backgroundSide = 192;
const size = 44;
const corners = [0, 2, 5, 7];
const locations = [[5,5],[74,5],[143,5],[5,74],[143,74],[5,143],[74,143],[143,143]];
const points = Array.from({length:36}, (_,i)=>[3+i%6*7,3+Math.floor(i/6)*7]);
const compare = (a: number[], b: number[]) => Math.max(...a.map((v,i)=>Math.abs(v-b[i])));

export function analyzeBackground(rgb: ArrayLike<number>) {
  if (rgb.length !== backgroundSide ** 2 * 3) throw new Error('Invalid background sample size');
  const channel = (x: number,y: number,c: number) => rgb[(y*backgroundSide+x)*3+c];
  const color = (x: number,y: number) => [0,1,2].map(c=>channel(x,y,c));
  const chroma = (a: number[], b: number[]) => (
    Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]))/3;
  const windows = locations.map(([x,y])=>{
    const colors = points.map(([dx,dy])=>color(x+dx,y+dy));
    const median = [0,1,2].map(c=>colors.map(p=>p[c]).sort((a,b)=>a-b)[18]);
    const spread = colors.reduce((sum,p)=>sum+chroma(p,median),0)/colors.length;
    const inliers = colors.filter(p=>compare(p,median)<=16).length/colors.length;
    const activity = points.reduce((sum,[dx,dy])=>sum+chroma(color(x+dx,y+dy),color(x+dx+1,y+dy)),0)/points.length;
    return {x,y,median,spread,inliers,activity};
  });
  const strongest = windows.map(w=>{
    const matches = windows.map(p=>compare(p.median,w.median)<=15 && p.inliers>=.84);
    return { window:w, votes:matches.filter(Boolean).length, corners:corners.filter(i=>matches[i]).length };
  }).sort((a,b)=>b.votes-a.votes || b.corners-a.corners || a.window.spread-b.window.spread)[0];
  // A period must beat neighboring displacements, and the same lag must recur
  // in separated windows. Use different sample parities to avoid stripe aliasing.
  let periodic = {votes:0, jump:0, agreement:0, from:0, bothSides:false};
  for (const axis of [0,1]) {
    const matches = windows.map(w=>{
      const errors: number[] = [];
      for (let lag=1; lag<=19; lag++) {
        let error=0, count=0;
        for (let b=0; b<size; b+=3) for (let a=(b%2); a<size-lag; a+=3) {
          const x=w.x+(axis?a:b), y=w.y+(axis?b:a);
          for(let c=0;c<3;c++)error+=Math.abs(channel(x,y,c)-channel(x+(axis?lag:0),y+(axis?0:lag),c));
          count+=3;
        }
        errors.push(error/count);
      }
      const contrast = Math.max(...errors);
      return errors.map((error, i)=>i>=2 && i<18 && contrast>=9 &&
        error<errors[i-1] && error<errors[i+1] && error<=contrast*.48 ? 1-error/contrast : 0);
    });
    for (let lag=2;lag<18;lag++) {
      const scores=matches.map(row=>row[lag]);
      const votes=scores.filter(Boolean).length;
      const agreement=scores.reduce((a,b)=>a+b,0)/Math.max(1,votes);
      if (votes>periodic.votes || (votes===periodic.votes && agreement>periodic.agreement)) {
        periodic={votes,jump:lag+1,agreement,from:scores.indexOf(Math.max(...scores)),
          bothSides:[0, 3, 5].some(i => scores[i] > 0) && [2, 4, 7].some(i => scores[i] > 0)};
      }
    }
  }
  const solid=strongest;
  // Distribute location, texture statistics and symmetry to the learned scorer.
  const sorted=(key: 'spread'|'inliers'|'activity')=>windows.map(w=>w[key]).sort((a,b)=>a-b);
  const stats=[solid.votes/8,solid.corners/4,periodic.votes/8,periodic.agreement,periodic.jump/20,
    ...(['spread','inliers','activity'] as const).flatMap(key=>{
      const values=sorted(key);
      return [values[1],values[4],values[6]].map(value=>key==='inliers'?value:value/64);
    }),
    chroma(windows[1].median,windows[6].median)/255,
    chroma(windows[3].median,windows[4].median)/255,
    chroma(windows[0].median,windows[7].median)/255];
  const box=(window:number)=> {
    const w=windows[window];
    return {x:w.x/backgroundSide,y:w.y/backgroundSide,w:size/backgroundSide,h:size/backgroundSide};
  };
  return {stats, solid:solid.votes, uniformCorners:solid.corners, periodic:periodic.votes,
    patternQuality:periodic.agreement, patternSample:box(periodic.from), patternBothSides:periodic.bothSides,
    smoothSample:box(windows.map(w=>w.activity+w.spread*.13).reduce((best,n,i,all)=>n<all[best]?i:best,0))};
}
