"""Color-match a field to the album's background and render a 1/8-height sleeve overlap."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, median_filter

# Clean vertical intervals along the sleeve's leading edge, in fractions of its height.
# Skip title strokes and cut-off foreground objects when sampling the material.
CLEAN_ROWS = {
    'aespa-armageddon': [(0, .27), (.68, 1)],
    'aespa-attitude': [(0, .08), (.35, .98)],
    'aespa-hot-mess': [(.05, .14), (.34, .45), (.77, .85)],
    'aespa-lifes-too-short': [(.12, .26), (.37, .44), (.8, .93)],
    'feel-special': [(.02, .95)],
    'formula': [(0, .21), (.62, 1)],
    'ilife-kyawapoppindoo': [(.33, .46), (.58, .66), (.80, .85)],
    'ilife-mega-pack': [(.01, .1), (.34, .42), (.86, .95)],
    'ilife-megalife-live': [(.01, .1), (.34, .42), (.86, .95)],
    'itzy-boys-like-you': [(0, .53)],
    'itzy-checkmate': [(.01, .20), (.48, .54)],
    'itzy-tunnel-vision': [(0, .10), (.82, 1)],
    'ive-all-night': [(.61, .91)],
    'ive-fashion': [(.16, .65)],
    'ive-ive-mine': [(0, .028), (.93, .98)],
    'izna-set-the-tempo': [(.01, .56), (.92, .98)],
    'seventeen-happy-burstday': [(.02, .18), (.50, .98)],
    'with-you-th': [(.01, .38), (.44, .56)],
}

# Some sleeves have an intentional object across the whole edge. Sample the
# background itself inside the artwork rather than using the object's edge color.
SWATCHES = {
    'seventeen-17-carat': (.42, .79, .60, .86),
    'seventeen-debut': (.42, .79, .60, .86),
    'ive-ive-mine': (.48, .005, .56, .035),
    'ilife-booster-pack': (.006, .006, .03, .03),
}
# Scanned edge rules are not part of the paper or foil.
BORDER = {'izna-fancon': .022, 'aespa-black-mamba': .005,
          'seventeen-17-carat': .016, 'seventeen-debut': .016,
          'merry-happy': .006}

# At these edges an illuminated subject is cut by the print. Carry its ambient
# light into the adjacent material, without copying a second outline or letter.
EDGE_LIGHT = {
    'ive-ive-mine', 'itzy-checkmate', 'ilife-mega-pack', 'ilife-megalife-live',
    'ilife-kyawapoppindoo', 'aespa-lifes-too-short', 'aespa-hot-mess',
    'itzy-tunnel-vision', 'with-you-th',
}

# Signed rise per horizontal pixel for the dominant printed lines, in image
# coordinates. Other continuous surfaces estimate their local tangent.
SLOPES = {'aespa-armageddon': -1.55, 'izna-set-the-tempo': -.56,
          'izna-sass': -1.53}


def boundary_flow(record, sleeve, field, desired, mask):
    height, width = field.shape[:2]
    # Structure tensor of the nearby print. Measuring the contour normal gives
    # the tangent even when the dark/light polarity changes across a stroke.
    luminance = gaussian_filter(sleeve[:, :52].mean(axis=2), 1.5)
    gy, gx = np.gradient(luminance)
    cross = gaussian_filter1d(np.mean(gx * gy, axis=1), 12)
    power = gaussian_filter1d(np.mean(gy * gy, axis=1), 12)
    slope = np.clip(-cross / (power + .15), -2.8, 2.8)
    if record in SLOPES:
        slope[:] = SLOPES[record]
    reach = min(width, 164)
    yy, dx = np.mgrid[:height, reach-1:-1:-1]
    # Sample across the join along the line, rather than folding it back on
    # itself. Keep source texture scale and leave foreground outside the mask.
    sy = yy + slope[:, None] * (2 * dx + 1)
    sx = dx.astype(float)
    valid = (sy >= 0) & (sy <= height-1)
    def sample(plane):
        return map_coordinates(plane, (sy, sx), order=1, mode='nearest')
    continuation = np.stack([sample(c) for c in sleeve.transpose(2,0,1)], axis=-1)
    sample_rows = np.clip(sy.astype(int), 0, height-1)
    diff = np.max(np.abs(continuation - desired[sample_rows]), axis=2)
    opacity = valid * mask[sample_rows] * (1-fade((diff-22)/50)) * (1-fade(dx/reach))
    field[:, -reach:] += opacity[:,:,None] * (continuation-field[:, -reach:])

def fade(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def join_cover(record, plate, original):
    height = 512
    overlap = height // 8
    def at_height(image):
        return np.asarray(image.convert('RGB').resize(
            (round(image.width * height / image.height), height), Image.Resampling.LANCZOS), dtype=float)
    field = at_height(plate).copy()
    sleeve = at_height(original)
    width = field.shape[1]
    border = round(height * BORDER.get(record, 0))
    rows = np.arange(height)
    clean = np.zeros(height, dtype=bool)
    for start, end in CLEAN_ROWS.get(record, [(0, 1)]):
        clean[round(start * height):round(end * height)] = True
    edge = np.median(sleeve[:, border + 1:border + 8], axis=1)
    desired = np.stack([np.interp(rows, rows[clean], channel[clean]) for channel in edge.T], axis=1)
    desired = gaussian_filter1d(median_filter(desired, (9, 1)), 5, axis=0)
    if record in SWATCHES:
        x0, y0, x1, y1 = (round(v * dim) for v, dim in zip(SWATCHES[record], [sleeve.shape[1], height] * 2))
        swatch = np.median(sleeve[y0:y1, x0:x1], axis=(0, 1))
        field += swatch - np.median(field, axis=(0, 1))
        desired[:] = swatch

    # Match the illumination on a broad band, leaving high-frequency grain intact.
    field_edge = gaussian_filter1d(np.median(field[:, -12:], axis=1), 6, axis=0)
    distance = np.arange(width - 1, -1, -1)
    field += (desired - field_edge)[:, None, :] * np.exp(-distance / 104)[None, :, None]

    # Transfer real grain at the boundary only on background, retaining original
    # foreground silhouettes, even where they run into the edge of the album.
    if record not in SWATCHES and not border:
        boundary_flow(record, sleeve, field, desired, clean)
    if record in EDGE_LIGHT:
        spill = sleeve[:, 0] - field[:, -1]
        broad = gaussian_filter1d(spill, 24, axis=0)
        fine = gaussian_filter1d(spill, 3, axis=0)
        for light, reach in ((broad, 57), (fine - broad, 15), (spill - fine, 2)):
            field += light[:, None, :] * np.exp(-distance / reach)[None, :, None]

    # Feather the material inside the sleeve as well. The outer end of this
    # overlap consists of unmodified cover pixels so the renderer can crop it.
    original_band = sleeve[:, :overlap]
    background = (1 - fade((np.max(np.abs(original_band - desired[:, None]), axis=2) - 18) / 48))
    background *= gaussian_filter1d(clean.astype(float), 3)[:, None]
    if border:
        background[:, :border] = 1
    if record in ('seventeen-17-carat', 'seventeen-debut'):
        background[:, border:] = 0
    # Mirroring only the underlying material, never the subject, supplies texture
    # through removed scan rules and avoids a blurry vertical strip.
    weight = background * (1 - fade(np.arange(overlap) / (overlap * .8)))
    continuation = field[:, -overlap:][:, ::-1]
    band = original_band + weight[:, :, None] * (continuation - original_band)
    pixels = np.concatenate([field, band], axis=1)
    return Image.fromarray(np.clip(np.rint(pixels), 0, 255).astype('uint8'))
