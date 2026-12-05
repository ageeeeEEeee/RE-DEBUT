"""Find and verify a sample that continues a specified cover boundary."""
from dataclasses import dataclass

import numpy as np

from scipy.ndimage import gaussian_filter, maximum_filter
from scipy.signal import fftconvolve

SIDE=240


@dataclass(frozen=True)
class Match:
    x: int
    y: int
    width: int
    height: int
    dx: int
    dy: int
    prototype: float
    overlap: float
    color_error: float
    danger: float
    score: float
    phase_gain: float
    second_copy: float

    def location(self):
        return self.x+self.dx-self.width,self.y+self.dy,self.width,self.height


def local_tone(rgb):
    luma=rgb@[.299,.587,.114]
    components=np.stack((luma,.45*(rgb[:,:,0]-rgb[:,:,1]),.45*(rgb[:,:,2]-rgb[:,:,1])),axis=2)
    return (gaussian_filter(components,(.56,.56,0))-gaussian_filter(components,(4,4,0))).astype(np.float32)


def local_sums(a,h,w):
    table=np.pad(a,((1,0),(1,0),(0,0))).cumsum(0).cumsum(1)
    return table[h:,w:]-table[:-h,w:]-table[h:,:-w]+table[:-h,:-w]


def normalized_matches(features,template):
    h,w=template.shape[:2]
    adjusted=template-template.mean(axis=(0,1))
    norm=float(np.linalg.norm(adjusted))
    if norm<(h*w)**.5*.0015:
        return None
    product=fftconvolve(features,adjusted[::-1,::-1,:],mode='valid',axes=(0,1)).sum(2)
    energy=local_sums(features**2,h,w)-local_sums(features,h,w)**2/(h*w)
    scale=np.sqrt(np.maximum((h*w)*.001**2,energy.sum(2)))
    return np.clip(product/(scale*norm),-1,1)


def similarity(a,b):
    u=a-a.mean((0,1)); v=b-b.mean((0,1))
    return float(np.sum(u*v)/max(1e-8,np.linalg.norm(u)*np.linalg.norm(v)))


def proposals(image,features,danger):
    side=image.shape[0]
    for h,w in ((32,16),(52,25)):
        for x in (0,8,20):
            # The withheld columns are checked at a different phase from the
            # interior template used to find the displacement.
            held=6 if w==16 else 9
            for y in range(0,side-h+1,16):
                if np.quantile(danger[y:y+h,x:x+held],.7)>.93:
                    continue
                query=features[y:y+h,x+held:x+held+w]
                correlation=normalized_matches(features,query)
                if correlation is None:
                    continue
                maximum=correlation==maximum_filter(correlation,size=5)
                ygrid,xgrid=np.ogrid[:correlation.shape[0],:correlation.shape[1]]
                dx=xgrid-x-held
                valid=(dx>=4)&(dx<=side*.47)&(abs(ygrid-y)<=side*.26)
                indices=np.flatnonzero(maximum & valid & (correlation>=.57))
                winners=indices[np.argsort(correlation.flat[indices])[-4:][::-1]]
                for pick in winners:
                    yy,xx=np.unravel_index(pick,correlation.shape)
                    yield (x,y,h,held,int(xx-x-held),int(yy-y),float(correlation[yy,xx]))


def verify(image,features,danger,trial):
    x,y,height,held,dx,dy,correlation=trial
    yy=y+dy
    anchor=features[y:y+height,x:x+held]
    shifted=features[yy:yy+height,x+dx:x+dx+held]
    overlap=similarity(anchor,shifted)
    if overlap<.60:
        return None
    original=image[y:y+height,x:x+held]
    reference=image[yy:yy+height,x+dx:x+dx+held]
    delta=original-reference
    cast=np.median(delta,axis=(0,1))
    error=float(np.mean(abs(delta)))
    texture_error=float(np.mean(abs(delta-cast)))
    if error>.10 or texture_error>.061:
        return None
    width=min(dx,max(8,round(len(image)*.105)))
    source_left=x+dx-width
    source=danger[yy:yy+height,source_left:x+dx+held]
    danger_level=float(np.quantile(source,.75))
    if danger_level>.87 or float(np.mean(source>.88))>.13:
        return None
    # Require a worse match when tested away from the proposed repeat. This
    # rules out broad gradient blocks that match at almost any displacement.
    half_phase=max(2,min(5,dx//3))
    sides=[d for d in (-half_phase,half_phase) if 0<=x+dx+d and x+dx+d+held<=len(image)]
    if not sides:
        return None
    off=max(similarity(anchor,features[yy:yy+height,x+dx+d:x+dx+d+held]) for d in sides)
    gain=max(0,overlap-off)
    if gain<.075:
        return None
    # A straight edge can slide along its tangent and still match perfectly.
    # A repeating design has a preferred phase along its translation vector.
    along=[]
    for fraction in (.21,.36,.54,.72):
        off_x=x+int(np.rint(dx*fraction)); off_y=y+int(np.rint(dy*fraction))
        if 0<=off_x<=len(image)-held and 0<=off_y<=len(image)-height:
            along.append(similarity(anchor,features[off_y:off_y+height,off_x:off_x+held]))
    phase_gain=max(0,overlap-float(np.median(along))) if along else 0
    yy2=y+dy*2; xx2=x+dx*2
    second_copy=similarity(anchor,features[yy2:yy2+height,xx2:xx2+held]) if (
        0<=yy2<=len(image)-height and xx2<=len(image)-held) else 0
    score=.30*correlation+.25*overlap+.19*min(1,gain/.40)+.18*(1-min(1,error/.11))+.08*min(1,width/16)
    score-=.12*danger_level + .07*x/.1/len(image) + .035*abs(dy)/(.26*len(image))
    return Match(x,y,width,height,dx,dy,correlation,overlap,error,danger_level,score,phase_gain,second_copy)


def locate(rgb,danger,min_score=.64,max_candidates=6,guard=None):
    features=local_tone(rgb)
    matches=[]
    for trial in proposals(rgb,features,danger):
        match=verify(rgb,features,danger,trial)
        if match is not None and match.score>=min_score and (guard is None or guard(match)):
            matches.append(match)
    matches.sort(key=lambda m:m.score,reverse=True)
    distinct=[]
    for match in matches:
        # Keep alternatives with at least a different region or repeat direction.
        if all(abs(m.y-match.y)>16 or abs(m.dx-match.dx)>5 or abs(m.dy-match.dy)>4 for m in distinct):
            distinct.append(match)
        if len(distinct)==max_candidates:
            break
    return distinct


def render_join(rgb,match):
    """Render just the verified band. The cover and its untested rows stay intact."""
    yy=match.y+match.dy
    left=match.x+match.dx-match.width
    stripe=rgb[yy:yy+match.height,left:left+match.width].copy()
    original=rgb[match.y:match.y+match.height,match.x:]
    overlap=min(8,original.shape[1],len(rgb)-left-match.width)
    source=rgb[yy:yy+match.height,left+match.width:left+match.width+overlap]
    tone=np.clip(np.median(original[:,:overlap]-source,axis=(0,1)),-.035,.035)
    corrected=np.clip(stripe+tone,0,1)
    return np.concatenate((corrected,original),axis=1)
