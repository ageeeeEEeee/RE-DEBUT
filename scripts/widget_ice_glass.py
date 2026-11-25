"""Orthographic glass relief for the HANDLE WITH CARE date numerals.

Use the font's contours as the footprint. All height, normals, reflections,
transmission and shadows are generated here in glyph space; the input has no lighting.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ENCODING = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def contours(commands):
    pos = 0
    def point():
        nonlocal pos
        values = []
        for _ in range(2):
            n = ENCODING.index(commands[pos]) * 64 + ENCODING.index(commands[pos+1])
            values.append((n-512)*4)
            pos += 2
        return np.array(values, dtype=float)

    rings = []
    while pos < len(commands):
        op = commands[pos]
        pos += 1
        if op == 'm':
            ring = [point()]
        elif op == 'l':
            ring.append(point())
        elif op == 'q':
            end, control = point(), point()
            start = ring[-1]
            for t in np.linspace(0, 1, 13)[1:]:
                ring.append((1-t)**2 * start + 2*(1-t)*t*control + t*t*end)
        elif op == 'z':
            rings.append(np.array(ring))
        else:
            raise ValueError(op)
    return rings


def inside_distance(mask):
    # Exact Euclidean distance by two separable squared-distance transforms.
    d = np.where(mask, np.inf, 0.0)
    for axis in [0, 1]:
        a = d if axis == 0 else d.T
        idx = np.arange(a.shape[1])
        squared = (idx[:, None] - idx[None, :]) ** 2
        for i in range(len(a)):
            a[i] = np.min(a[i, :, None] + squared, axis=0)
    return np.sqrt(d)


def blurred(field, radius):
    # Signed float height fields need a linear blur, without 8-bit quantization.
    kernel_x = np.arange(-int(np.ceil(3*radius)), int(np.ceil(3*radius))+1)
    weights = np.exp(-.5*(kernel_x/radius)**2)
    weights /= weights.sum()
    def smooth(line):
        return np.convolve(np.pad(line, len(kernel_x)//2, mode='edge'), weights, mode='valid')
    return np.apply_along_axis(smooth, 0, np.apply_along_axis(smooth, 1, field))


def relief(rings, cell, bounds, em):
    w, h = cell
    xmin, ymin, xmax, ymax = bounds
    points = np.concatenate(rings)
    lo, hi = points.min(axis=0), points.max(axis=0)
    silhouette = Image.new('1', cell)
    for ring in rings:
        coords = (ring-lo)/(hi-lo)
        xy = np.column_stack((xmin+coords[:,0]*(xmax-xmin-1), ymax-1-coords[:,1]*(ymax-ymin-1)))
        layer = Image.new('1', cell)
        ImageDraw.Draw(layer).polygon(list(map(tuple,xy)),fill=1)
        silhouette = ImageChops.logical_xor(silhouette,layer)

    mask = np.asarray(silhouette)
    dist = inside_distance(mask)
    # A rounded lenticular cross section over each stroke, including hole walls.
    radius = max(2.0, np.quantile(dist[mask], .96))
    q = np.clip(dist/(radius*1.28),0,1)
    y,x = np.mgrid[:h,:w] / em
    height = radius*.90*np.sqrt(np.maximum(0,2*q-q*q))
    height *= 1 + .075*np.sin(11*x+3*y) + .045*np.cos(13*y-5*x)
    height = blurred(height, max(.55,em*.006))
    return mask, height, radius, dist


def model_glyph(rings, cell, bounds, em):
    mask, height, radius, dist = relief(rings, cell, bounds, em)
    y,x = np.mgrid[:cell[1],:cell[0]] / em
    dy, dx = np.gradient(height)
    nz = 1/np.sqrt(1+dx*dx+dy*dy)
    nx, ny = -dx*nz, -dy*nz
    # Reflection direction for a view straight down the Z axis.
    rx, ry, rz = 2*nx*nz, 2*ny*nz, 2*nz*nz-1
    def softbox(cx,cy,sx,sy,tilt):
        u,v=rx-cx,ry-cy
        c,s=np.cos(tilt),np.sin(tilt)
        return np.exp(-.5*(((u*c+v*s)/sx)**4+((-u*s+v*c)/sy)**4))*np.clip((rz+.85)*2.5,0,1)

    key = softbox(-.52,-.54,.60,.21,-.64)
    broad = softbox(-.31,-.61,.86,.45,-.42)
    kicker = softbox(.47,.72,.44,.105,-.65)
    fresnel = .027 + .973*(1-nz)**5  # dielectric, IOR about 1.39
    # Linear-light premultiplied layers, encoded as straight-alpha sRGB for the widget.
    color = np.zeros((h,w,3))
    opacity = np.zeros((h,w))
    def light_layer(tone, strength):
        nonlocal color,opacity
        strength = np.clip(strength,0,1)
        color = color*(1-strength[:,:,None])+np.array(tone)*strength[:,:,None]
        opacity += (1-opacity)*strength

    thickness = height / radius
    # Trace the transmitted ray into a defocused, blue-white studio backing.
    # The residual alpha transmits the real widget background at composition time.
    eta = 1/1.39
    cos_t = np.sqrt(1-eta*eta*(1-nz*nz))
    bend = eta*nz-cos_t
    depth = (height/em+.065)/np.maximum(.15,eta-bend*nz)
    u,v = x+bend*nx*depth, y+bend*ny*depth
    backing = np.clip(.49+.34*np.sin(6.8*u-4.1*v)+.17*np.cos(8.1*v+3.7*u),0,1)
    blue = np.array([.34,.55,.83]) + backing[:,:,None]*[.16,.14,.08]
    light_layer(blue, .32+.44*thickness)
    light_layer([.24,.43,.69], .40*(1-nz)*(1-key))     # light lost near the sidewall
    light_layer([.91,.97,1.0], .44*broad)
    light_layer([1.0,1.0,1.0], .94*key)
    light_layer([.93,.98,1.0], .84*kicker)
    fill = softbox(.63,.12,.20,.84,.29)
    light_layer([.77,.89,1.0], .36*fill)
    light_layer([.88,.96,1.0], .48*fresnel)
    # Thin internal reflection around the lower wall, spaced from the outer rim.
    internal = np.exp(-((dist/em-.025)/.012)**2)*np.clip(.58+.55*ny+.25*nx,0,1)
    light_layer([.90,.96,1], .78*internal)
    # White contour breaks into stronger and weaker arcs with the lighting direction.
    rim = np.exp(-((dist/em-.005)/.008)**2)
    light_layer([.94,.98,1.0], rim*np.clip(.54-.30*nx-.36*ny, .14,.96))
    straight = np.clip(color/np.maximum(opacity[:,:,None],1e-6),0,1)
    srgb = np.where(straight<=.00313,12.92*straight,1.055*straight**(1/2.4)-.055)
    rgba = np.dstack((srgb,opacity*mask))
    glass = Image.fromarray(np.rint(rgba*255).astype('uint8'))
    # Only the part of the cast shadow outside the relief is composited.
    # This keeps the center clear and lets the actual selected backing show through.
    footprint = Image.fromarray((mask*255).astype('uint8'))
    shadow = Image.new('L',cell)
    shadow.paste(footprint,(round(.013*em),round(.030*em)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(.012*em))
    shadow = ImageChops.subtract(shadow,footprint).point(lambda a: round(a*.68))
    result = Image.new('RGBA',cell,(72,114,160))
    result.putalpha(shadow)
    result.alpha_composite(glass)
    return result


def glyph_models(faces, profile, atlas):
    # Use the existing atlas solely for registered ink bounds and its frame metrics.
    original = Image.open(faces/'painted-widget'/(profile+'.png')).convert('RGBA')
    glyphs = json.loads((faces/'widget-outlines.json').read_text('utf8'))[profile][2]
    density = 3
    for char,(x,y,w) in atlas['palettes'][0].items():
        glyph = np.asarray(original.crop((x,y,x+w,y+atlas['glyphHeight'])))
        core = (glyph[:,:,3]>200) & (glyph[:,:,:3].mean(axis=2)>145)
        yy,xx = np.nonzero(core)
        bounds = np.array([xx.min(),yy.min(),xx.max()+1,yy.max()+1])*density
        cell = (w*density,atlas['glyphHeight']*density)
        yield char, (x*density,y*density), (contours(glyphs[char][1]),cell,bounds,atlas['em']*density)


def render_sheet(faces, profile, atlas):
    sheet = Image.new('RGBA',(3*atlas['width'],3*atlas['height']))
    for _, location, geometry in glyph_models(faces, profile, atlas):
        sheet.paste(model_glyph(*geometry),location)
    return sheet
