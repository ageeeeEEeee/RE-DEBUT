"""Tune widget date inks against sampled small and medium widget renders.

Usage: python scripts/build-widget-date-contrast.py [backdrops.json]
Each entry contains a widget poster, a composed date, its point size and its
layout. Bitmap names refer to build-widget.mjs's content-addressed artwork.
Run against the unadjusted glyph atlases when updating cover art.
"""
import base64
import io
import gzip
import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFilter

root = Path(__file__).resolve().parents[1]
faces = root / 'src/assets/fonts/cover-dates'
dest = faces / 'widget-contrast'
dest.mkdir(exist_ok=True)
paint = json.loads((faces / 'painted-widget-glyphs.json').read_text('utf8'))
pack = dict(json.loads((root / 'public/re-debut-artwork.json').read_text('utf8'))['images'])
manifest = {}


@lru_cache(maxsize=32)
def bitmap(name):
    return Image.open(io.BytesIO(base64.b64decode(pack[name]))).convert('RGBA')


def raster(model):
    if 'name' in model:
        return bitmap(model['name'])
    size = model['size']
    output = Image.new('RGBA', (round(size['width']), round(size['height'])))
    for op in model['ops']:
        r = op['rect']
        x, y, w, h = [round(r[k]) for k in ('x', 'y', 'width', 'height')]
        if 'image' in op:
            tile = raster(op['image'])
            if tile.size != (w, h):
                tile = tile.resize((max(1, w), max(1, h)), Image.Resampling.LANCZOS)
            output.alpha_composite(tile, (x, y))
        else:
            ImageDraw.Draw(output).rectangle((x, y, x+w-1, y+h-1), fill=op['color']['hex'])
    return output


def luminance(rgb):
    rgb = np.asarray(rgb, dtype=float) / 255
    linear = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    return linear @ [.2126, .7152, .0722]


def contrast(a, b):
    return (np.maximum(a, b) + .05) / (np.minimum(a, b) + .05)


def ice_lettering(glyph, em):
    # Shape the reflections with the silhouette, including counters and the period.
    rgba = np.asarray(glyph, dtype=float)
    alpha = rgba[:, :, 3] / 255
    body = (alpha > .58) & (rgba[:, :, :3].mean(axis=2) > 102)
    surface = Image.fromarray((body * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(em * .023))

    def incidence(dx, dy):
        shifted = Image.new('L', glyph.size)
        shifted.paste(surface, (dx, dy))
        return np.maximum(0, (np.asarray(surface, dtype=float) - np.asarray(shifted, dtype=float)) / 255)

    shoulder = max(2, round(em * .050))
    glint = incidence(shoulder, shoulder)
    bevel = incidence(-shoulder, -shoulder)
    reflected = incidence(-1, -1)
    color = rgba[:, :, :3] * [.89, .945, 1.]
    for weight, tone in [(bevel * .54, [88, 134, 185]), (reflected * .66, [210, 238, 255]),
                         (np.minimum(1, glint * 2.2), [255, 255, 255])]:
        color += (np.asarray(tone) - color) * weight[:, :, None]
    rgba[:, :, :3] = color
    glyph = Image.fromarray(np.clip(rgba, 0, 255).astype('uint8'))
    # A short blue contact shadow separates ice from the blue gingham.
    shade = Image.new('L', glyph.size)
    shade.paste(surface.filter(ImageFilter.MaxFilter(3)), (1, 1))
    shade = shade.filter(ImageFilter.GaussianBlur(.62)).point(lambda value: round(value * .83))
    base = Image.new('RGBA', glyph.size, (53, 87, 135))
    base.putalpha(shade)
    base.alpha_composite(glyph)
    return base


def finish(profile, style, rgb, strong):
    name = profile + '-' + style
    if name in written:
        return name
    atlas = paint['atlases'][profile]
    sheet = Image.open(faces / 'painted-widget' / (profile + '.png')).convert('RGBA')
    result = Image.new('RGBA', sheet.size)
    for palette in atlas['palettes']:
        for x, y, w in palette.values():
            glyph = sheet.crop((x, y, x+w, y+atlas['glyphHeight']))
            if profile == 'izna-handle-with-care':
                result.paste(ice_lettering(glyph, atlas['em']), (x, y))
                continue
            alpha = glyph.getchannel('A')
            radius = max(1, round(atlas['em'] * (.032 if strong else .020)))
            spread = alpha.filter(ImageFilter.MaxFilter(radius*2+1))
            mask = Image.new('L', glyph.size)
            mask.paste(spread, (0, 1))
            mask = mask.filter(ImageFilter.GaussianBlur(.55)).point(lambda v: round(v * (.95 if strong else .82)))
            base = Image.new('RGBA', glyph.size, rgb)
            base.putalpha(mask)
            base.alpha_composite(glyph)
            result.paste(base, (x,y))
    result.save(dest / (name+'.png'), optimize=True)
    written.add(name)
    return name


written = set()
if len(sys.argv) > 1:
    samples = Path(sys.argv[1]).read_bytes()
else:
    samples = gzip.decompress((root/'scripts/widget-date-backdrops.json.gz').read_bytes())
for job in json.loads(samples):
    ident, family, variant = [job[k] for k in ('id','family','variant')]
    wide = family == 'medium'
    poster = raster(job['background'])
    w, h = [max(1, round(job['face'][k]*2)) for k in ('width','height')]
    digits = raster(job['lettering']).resize((w,h), Image.Resampling.LANCZOS)
    x = 24 if wide or variant.endswith('-left') else poster.width - 24 - w
    y = poster.height - (54 if wide else 20) - h
    if ident == 'aespa-black-mamba':
        x += 20 if wide else (-12 if variant.endswith('-right') else 0)
        y += 6
    backdrop = np.asarray(poster.convert('RGB').crop((x,y,x+w,y+h)))
    pixels = np.asarray(digits)
    mask = pixels[:,:,3] >= 150
    edge = mask & (np.asarray(digits.getchannel('A').filter(ImageFilter.MinFilter(5))) < 135)
    if np.count_nonzero(edge) < 8:
        edge = mask
    if not edge.any():
        continue
    bg = luminance(backdrop[edge])
    fg = luminance(pixels[:,:,:3][edge])
    poor = np.mean(contrast(fg,bg) < 2.65)
    if poor < .40:
        continue
    dark, light = (27,38,57), (248,246,238)
    target = max((dark,light), key=lambda rgb: np.quantile(contrast(luminance(rgb),bg),.25))
    profile = paint['aliases'].get(ident,ident)
    if profile in paint['atlases']:
        strong = poor >= .67
        style = ('ink' if target==dark else 'ivory') + ('-deep' if strong else '')
        result = {'finish': finish(profile,style,target,strong)}
    else:
        original = np.median(pixels[:,:,:3][mask], axis=0)
        for amount in np.linspace(.1,1,10):
            ink = np.rint(original*(1-amount)+np.array(target)*amount).astype(int)
            if np.mean(contrast(luminance(ink),bg)>=3.2) >= .80:
                break
        result = {'ink':'#' + ''.join(format(i,'02x') for i in ink)}
    manifest.setdefault(ident,{})[family if wide else family+'-'+variant] = result

(dest.parent/'widget-date-contrast.json').write_text(json.dumps(manifest,sort_keys=True,separators=(',',':'))+'\n','utf8')
print(len(manifest),'records with corrections;',len(written),'shadow atlases')
