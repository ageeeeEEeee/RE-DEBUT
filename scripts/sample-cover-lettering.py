"""Measure title ink, stroke proportions and finish from reviewed cover regions.

Pass a directory containing cover images named by catalog ID. The checked-in
measurements allow builds to reproduce the numerals without the full artwork.
"""
import argparse
import json
import re
import xml.etree.ElementTree as ET
from math import atan, degrees
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageFilter, ImageOps
from scipy.ndimage import distance_transform_edt, find_objects, label

ROOT = Path(__file__).resolve().parents[1]
LIBRARY = ROOT / 'src/assets/fonts/cover-dates'
CANVAS = 480


def clamp(value, lower, upper):
    return min(upper, max(lower, value))


def reference_crop(file, region):
    with Image.open(file) as cover:
        source = ImageOps.contain(cover.convert('RGB'), (CANVAS, CANVAS), Image.Resampling.LANCZOS)
    tile = Image.new('RGB', (CANVAS, CANVAS), '#e3e3e3')
    tile.paste(source, ((CANVAS - source.width) // 2, (CANVAS - source.height) // 2))
    return tile.crop(tuple(round(value * CANVAS / 100) for value in region))


def measure(file, reference):
    pixels = np.asarray(reference_crop(file, reference['region']), dtype=np.int16)
    target = np.array(ImageColor.getrgb(reference['inkHint']), dtype=np.int16)
    distance = np.linalg.norm(pixels - target, axis=2)
    mask = distance <= 53
    labels, _ = label(mask, structure=np.ones((3, 3)))
    minimum_height = max(4, round(mask.shape[0] * .13))
    candidates = []
    count = np.bincount(labels.ravel())
    for index, region in enumerate(find_objects(labels), start=1):
        if region is None:
            continue
        y, x = region
        height, width, area = y.stop - y.start, x.stop - x.start, count[index]
        if not (minimum_height <= height and 3 <= width and 9 <= area < mask.size * .24):
            continue
        if not (.12 <= width / height <= 3.5 and .13 < area / (width * height) < .94):
            continue
        stencil = labels[region] == index
        row, col = np.nonzero(stencil)
        thick = float(np.percentile(distance_transform_edt(stencil)[stencil], 70)) / height
        angle = 0
        if len(row) > 13 and np.var(row) > 1:
            angle = degrees(atan(-np.cov(row, col, bias=True)[0, 1] / np.var(row)))
        candidates.append((index, width / height, thick, angle, np.median(distance[region][stencil])))
    # Keep letter-shaped regions close to the inspected title ink.
    visible = mask
    weight, width, tilt = 0, 1.0, 0.0
    if len(candidates) >= 2:
        candidates.sort(key=lambda sample: sample[4])
        chosen = candidates[:16]
        visible = np.isin(labels, [entry[0] for entry in chosen])
        width_estimate, stroke, degree = np.median([entry[1:4] for entry in chosen], axis=0)
        width = clamp(1 + .11 * (float(width_estimate) - .64), .935, 1.065)
        weight = round(clamp((float(stroke) - .105) * 380, -54, 54))
        tilt = clamp(float(degree) * .12, -2.8, 2.8)
    if np.count_nonzero(visible) < 9:
        return {'ink': reference['inkHint'], 'width': 1, 'weight': 0, 'tilt': 0, 'grain': 0, 'contours': 0}
    values = pixels[visible]
    rgb = tuple(np.rint(np.median(values, axis=0)).astype(int))
    shades = values @ np.array((.2126, .7152, .0722))
    grain = round(float(np.percentile(shades, 85) - np.percentile(shades, 15)))
    return {'ink': '#' + bytes(int(value) for value in rgb).hex(), 'width': round(width, 4),
            'weight': weight, 'tilt': round(tilt, 2), 'grain': grain, 'contours': len(candidates)}


def trace_digit(path, spec):
    import vtracer

    pixels = np.asarray(reference_crop(path, spec['region']), dtype=float)
    delta = np.linalg.norm(pixels - np.array(ImageColor.getrgb(spec['ink'])), axis=2)
    components, _ = label(delta <= spec['distance'], structure=np.ones((3, 3)))
    counts = np.bincount(components.ravel())
    largest = counts[1:].max()
    keep = np.flatnonzero(counts >= max(3, largest * .065))
    mask = np.isin(components, keep[keep != 0])
    rows, cols = np.nonzero(mask)
    assert len(rows) >= 12
    if 'outline' in spec:
        return spec['outline']
    crop = mask[rows.min():rows.max()+1, cols.min():cols.max()+1]
    # Interpolate the sampled letter edges before tracing small printed glyphs.
    alpha = Image.fromarray((crop * 255).astype('uint8'))
    alpha = alpha.resize((alpha.width * 4, alpha.height * 4), Image.Resampling.LANCZOS)
    if spec.get('smooth'):
        alpha = alpha.filter(ImageFilter.GaussianBlur(spec['smooth']))
    alpha = alpha.point(lambda coverage: 255 if coverage >= 128 else 0)
    bitmap = Image.new('RGBA', (alpha.width + 4, alpha.height + 4), 'white')
    bitmap.paste('black', (2, 2, alpha.width + 2, alpha.height + 2), alpha)
    svg = vtracer.convert_pixels_to_svg(list(bitmap.getdata()), bitmap.size, colormode='binary',
                                         mode='spline', corner_threshold=71, filter_speckle=2, path_precision=2)
    paths = []
    for item in ET.fromstring(svg):
        if 'd' not in item.attrib:
            continue
        tx, ty = map(float, re.findall(r'-?[\d.]+', item.get('transform', 'translate(0,0)')))
        path = re.sub(r'-?\d+\.\d+', lambda value: f'{float(value.group()):.2f}'.rstrip('0').rstrip('.'),
                      item.attrib['d'].strip())
        paths.append([path, tx, ty])
    assert paths, (path, spec)
    return {'height': alpha.height, 'paths': paths}


def sample(artwork_dir):
    regions = json.loads((LIBRARY / 'lettering/reference-regions.json').read_text(encoding='utf-8'))
    cover_ids = {path.stem: path for path in sorted(artwork_dir.iterdir())
                 if path.is_file() and path.suffix.lower() in {'.image', '.jpg', '.jpeg', '.png', '.webp'}}
    measurements = {id: measure(cover_ids[id], region) for id, region in regions.items()}
    path = LIBRARY / 'lettering/reference-fit.json'
    rows = (json.dumps(id) + ': ' + json.dumps(properties, ensure_ascii=False) for id, properties in measurements.items())
    path.write_text('{\n  ' + ',\n  '.join(rows) + '\n}\n', encoding='utf-8')
    print(f'Measured title regions for {len(measurements)} covers.')
    digit_regions = json.loads((LIBRARY / 'lettering/reference-digit-regions.json').read_text(encoding='utf-8'))
    outlines = {id: {char: trace_digit(cover_ids[id], spec) for char, spec in digits.items()}
                for id, digits in digit_regions.items()}
    output = LIBRARY / 'lettering/reference-digit-outlines.json'
    output.write_text(json.dumps(outlines, indent=2) + '\n', encoding='utf-8')
    print(f'Traced {sum(map(len, outlines.values()))} printed digits across {len(outlines)} records.')



if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--artwork', type=Path, required=True)
    sample(parser.parse_args().artwork)
