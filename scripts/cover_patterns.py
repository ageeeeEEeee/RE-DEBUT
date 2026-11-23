"""Continue measured print repeats at the sleeve's scale and coordinate origin."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.optimize import differential_evolution
from scipy.signal import fftconvolve

# Periods in pixels on the indicated reference width. Each row-step can shift
# the next row horizontally (a half-drop damask). Boxes contain undecorated ink.
REPEATS = {
    'izna-fancon': (420, 134.1, 45.0, 67.05, [(.035,.01,.96,.19), (.035,.79,.96,.98)]),
    'izna-handle-with-care': (384, 16.7, 16.7, 0, [(.01,.01,.98,.075), (.04,.94,.96,.995)]),
    'ilife-kiss-hug': (384, 22.9, 22.9, 0, [(.007,.009,.175,.103), (.84,.003,.99,.157)]),
    'ilife-extra-pack': (384, 38.3, 38.3, 0, [(.01,.003,.19,.196), (.885,.008,.995,.17)]),
}


def area_mask(x, y, boxes, width, height):
    mask = np.zeros(x.shape, dtype=bool)
    for left, top, right, bottom in boxes:
        mask |= (left*width <= x) & (x < right*width) & (top*height <= y) & (y < bottom*height)
    return mask


def periodic_field(source, record, x, y):
    ref, period, step, stagger, boxes = REPEATS[record]
    height, width = source.shape[:2]
    scale = width/ref
    period, step, stagger = (v*scale for v in (period,step,stagger))
    # Reconstruct one repeat from multiple impressions, excluding overprinted
    # headlines and portraits. Sample at double resolution to preserve grid lines.
    tw, th = round(period*2), round(step*2)
    cy,cx = np.mgrid[:th,:tw]
    cx = cx*period/tw
    cy = cy*step/th
    samples=[]
    for row in range(int(height/step)+1):
        sy = cy + row*step
        for col in range(-1, int(width/period)+1):
            sx = cx + (row*stagger)%period + col*period
            mask = area_mask(sx,sy,boxes,width,height)
            if not mask.any():
                continue
            sample = np.stack([map_coordinates(c,(sy,sx),order=1,mode='nearest') for c in source.transpose(2,0,1)],axis=-1)
            sample[~mask]=np.nan
            samples.append(sample)
    tile=np.nanmedian(np.stack(samples),axis=0)
    if not np.all(np.isfinite(tile)):
        raise ValueError('Insufficient clean print area for '+record)
    if record == 'izna-fancon':
        # The photographed sheet changes exposure from top to bottom. That
        # lighting is not part of the floral print and must not repeat in bands.
        row_light = gaussian_filter1d(np.mean(tile, axis=1), 4, axis=0)
        tile += np.median(row_light, axis=0) - row_light[:, None]
    phase_y=(y%step)*th/step
    phase_x=((x-np.floor(y/step)*stagger)%period)*tw/period
    result = np.stack([map_coordinates(c,(phase_y,phase_x),order=1,mode='grid-wrap') for c in tile.transpose(2,0,1)],axis=-1)
    if record == 'izna-fancon':
        # Restore the continuous lighting once across the whole sheet. Use
        # unprinted paper just inside the photographed binding.
        side_light = gaussian_filter1d(np.median(source[:, 9:16], axis=1), 13, axis=0)
        result += np.stack([np.interp(y,np.arange(height),tone) for tone in side_light.T],axis=-1) - np.median(result,axis=(0,1))
    return result


def ring_field(source, x, y):
    h, w = source.shape[:2]
    sy, sx = np.mgrid[:h, :w]
    red, green, blue = source.transpose(2, 0, 1)
    annulus = (np.hypot(sx-w*.5, sy-h*.5) > w*.455) & (red > 175) & (red > blue*1.22)
    px, py = sx[annulus][::3], sy[annulus][::3]
    chroma = (green-blue)[annulus][::3]
    chroma -= chroma.mean()

    def error(params):
        cx, cy, period, aspect = params
        angle = 2*np.pi*np.hypot(px-cx, (py-cy)*aspect)/period
        return -np.hypot(np.sum(chroma*np.sin(angle)), np.sum(chroma*np.cos(angle))) / len(chroma)

    bounds = [(w*.35,w*.65),(h*.35,h*.65),(w*.045,w*.11),(.87,1.12)]
    cx, cy, period, aspect = differential_evolution(error, bounds, seed=17, tol=.0001).x
    pink = np.median(source[annulus & (green < 110)], axis=0)
    peach = np.median(source[annulus & (green > 170)], axis=0)
    mid = (pink[1] + peach[1]) / 2

    # The hand-printed arcs are not perfect circles. Fit a phase per ray at
    # the actual left edge, keeping the exact tangent through each crossing.
    radius = np.hypot(sx-cx, (sy-cy)*aspect)
    edge_y = cy + (sy-cy)*cx / np.maximum(1, cx-sx)
    confident = (sx < .115*w) & (red > 168) & (red > blue*1.20) & (edge_y >= 0) & (edge_y < h-1)
    confident &= np.minimum(np.linalg.norm(source-pink,axis=2), np.linalg.norm(source-peach,axis=2)) < 62
    zone = np.rint(edge_y[confident]).astype(int)
    angle = 2*np.pi*radius[confident]/period
    ink = green[confident] - mid
    def phase_part(weights):
        histogram = np.bincount(zone, weights=weights, minlength=h)
        return gaussian_filter1d(histogram, 4)
    phase = np.unwrap(np.arctan2(phase_part(ink*np.sin(angle)),phase_part(ink*np.cos(angle))))
    r = np.hypot(x-cx,(y-cy)*aspect)
    intersect = cy + (y-cy)*cx/(cx-x)
    fitted = 2*np.pi*r/period - np.interp(intersect,np.arange(h),phase)
    ink_mix = np.clip(.5 + np.cos(fitted)*2.9,0,1)
    return pink + ink_mix[...,None]*(peach-pink)


def register_tile(source, tile, x, y):
    # Locate the printed sample in the cover, solving its repeat scale and
    # phase. Matching two periods penalizes a chance match on a single line.
    target = source.mean(axis=2)
    best = None
    for scale in (.75, 1, 1.25):
        resized = tile.convert('RGB').resize((max(2,round(tile.width*scale)),max(2,round(tile.height*scale))),Image.Resampling.LANCZOS)
        cell = np.asarray(resized,dtype=float)
        block = np.tile(cell.mean(axis=2),(2,2))
        kernel = np.ones_like(block)
        error = (fftconvolve(target**2,kernel,mode='valid')
                 - 2*fftconvolve(target,block[::-1,::-1],mode='valid') + np.sum(block**2)) / block.size
        iy,ix = np.unravel_index(np.argmin(error),error.shape)
        if best is None or error[iy,ix]<best[0]:
            best = (error[iy,ix],ix,iy,cell)
    _,ix,iy,cell = best
    return np.stack([map_coordinates(c,(y-iy,x-ix),order=1,mode='grid-wrap') for c in cell.transpose(2,0,1)],axis=-1)


def print_repeat(record, original, tile=None):
    source=np.asarray(original.convert('RGB'),dtype=float)
    h,w=source.shape[:2]
    height, width, overlap = 512, 980, 64
    y,x=np.mgrid[:height,-width:overlap]
    x=(x+.5)*h/height-.5
    y=(y+.5)*h/height-.5
    if record in REPEATS:
        art=periodic_field(source,record,x,y)
    elif tile is not None:
        art=register_tile(source,tile,x,y)
    else:
        art=ring_field(source,x,y)
    sleeve=np.asarray(original.convert('RGB').resize((round(w*height/h),height),Image.Resampling.LANCZOS))
    # Most covers preserve their full right-hand artwork. A scanned black binding on
    # the fan-con artwork is replaced with the same repeat before its first letter.
    alpha=np.ones(overlap)
    if record=='izna-fancon':
        alpha=np.clip((np.arange(overlap)-8)/19,0,1)
        alpha=alpha*alpha*(3-2*alpha)
    art[:,width:]+=alpha[None,:,None]*(sleeve[:,:overlap]-art[:,width:])
    return Image.fromarray(np.uint8(np.clip(np.rint(art),0,255)))
