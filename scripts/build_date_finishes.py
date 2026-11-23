"""Produce the shared color-glyph atlases, specimens and downloadable sbix fonts."""
from io import BytesIO
import json
from math import atan2, ceil, cos, pi, sin
from pathlib import Path
from random import Random
import re
from shutil import copyfile

from fontTools.colorLib.builder import buildCOLR, buildCPAL
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.sbixGlyph import Glyph
from fontTools.ttLib.tables.sbixStrike import Strike
from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFilter, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'src/assets/fonts/cover-dates'
GLYPHS = '0123456789.'
PPEM = 120
SUPERSAMPLE = 2


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def open_color_lettering(id):
    return TTFont(ASSETS / 'lettering' / f'{id}.woff2', recalcTimestamp=False)


def put_color(canvas, color, mask):
    layer = Image.new('RGBA', canvas.size, color)
    layer.putalpha(mask)
    canvas.alpha_composite(layer)


def gradient(size, colors, top, bottom):
    width, height = size
    stripe = Image.new('RGB', (1, height))
    rgb = [ImageColor.getrgb(color) for color in colors]
    pixels = stripe.load()
    for y in range(height):
        scale = max(0, min(len(rgb) - 1, (y - top) / max(1, bottom - top) * (len(rgb) - 1)))
        left = min(len(rgb) - 2, int(scale))
        mix = scale - left
        pixels[0, y] = tuple(round(a + (b - a) * mix) for a, b in zip(rgb[left], rgb[left + 1]))
    return stripe.resize((width, height)).convert('RGBA')


def paint_texture(layer, kind, seed, intensity):
    width, height = layer.size
    detail = Image.new('RGBA', layer.size)
    draw = ImageDraw.Draw(detail)
    rng = Random(seed)
    if kind == 'checker':
        tile = 14
        for y in range(-tile, height, tile):
            for x in range(-tile, width, tile):
                if (x // tile + y // tile) % 2 == 0:
                    draw.polygon([(x, y + 4), (x + 7, y), (x + 14, y + 4), (x + 7, y + 9)], fill=(255, 255, 237, 85))
    if kind in {'glitter', 'checker'}:
        for index in range(max(12, width * height // (510 if kind == 'glitter' else 920))):
            x, y = rng.randrange(width), rng.randrange(height)
            radius = rng.choices([1, 2, 3], [6, 6, 1])[0]
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(255, 248, 243, rng.randrange(65, 175)))
            if index % 21 == 0:
                draw.polygon([(x, y - 7), (x + 2, y - 2), (x + 7, y), (x + 2, y + 2),
                              (x, y + 7), (x - 2, y + 2), (x - 7, y), (x - 2, y - 2)], fill=(255, 253, 238, 222))
    if kind == 'grain':
        for _ in range(width * height // 92):
            x, y = rng.randrange(width), rng.randrange(height)
            tone = rng.choice((30, 230))
            alpha = rng.randrange(45, 115)
            draw.line((x, y, x + rng.randrange(1, 5), y), fill=(tone, tone, tone, alpha))
    if intensity != 1:
        detail.putalpha(detail.getchannel('A').point(lambda opacity: min(255, round(opacity * intensity))))
    layer.alpha_composite(detail)


def paint_glyph(char, face, metrics, recipe, colors):
    bounds, advance, pad, baseline, height = metrics
    left, top, right, bottom = bounds
    x = pad - min(0, left)
    width = max(right, advance) - min(0, left) + pad * 2
    canvas = Image.new('RGBA', (width, height))

    def mask(radius=0, dx=0, dy=0):
        stencil = Image.new('L', canvas.size)
        ImageDraw.Draw(stencil).text((x + dx, baseline + dy), char, font=face, anchor='ls',
                                     fill=255, stroke_width=radius, stroke_fill=255)
        return stencil

    factor = SUPERSAMPLE
    dx, dy, radius, shadow = recipe['shadow']
    # Paint contact shadow and successively thinner outlines before the ink.
    put_color(canvas, shadow, mask(round(radius * factor), round(dx * factor), round(dy * factor)))
    for radius, color in reversed(recipe['outline']):
        put_color(canvas, color, mask(round(radius * factor)))
    full_body = mask()
    body = full_body
    if recipe['texture'] == 'wire' and char != '.':
        inner = full_body
        for dx, dy in [(-3, 0), (3, 0), (0, -3), (0, 3)]:
            inner = ImageChops.darker(inner, mask(dx=dx, dy=dy))
        body = ImageChops.subtract(full_body, inner)
        put_color(canvas, colors[-1], inner.point(lambda value: value // 5))
    fill = gradient(canvas.size, colors, baseline + top, baseline + bottom)
    paint_texture(fill, recipe['texture'], ord(char), recipe.get('textureStrength', 1))
    fill.putalpha(body)
    canvas.alpha_composite(fill)

    # A narrow, translucent upper-left edge imitates the printed or molded rim.
    rim = ImageChops.subtract(body, mask(dx=1 if recipe['texture'] == 'metal' else 2, dy=2))
    rim = rim.point(lambda value: round(value * (.57 if recipe['texture'] == 'metal' else .67)))
    put_color(canvas, recipe['highlight'], rim)
    return canvas.resize((round(width / factor), round(height / factor)), Image.Resampling.LANCZOS)


def render_glyphs(fonts, recipe, characters=GLYPHS):
    faces = []
    for font in fonts:
        data = BytesIO()
        font.flavor = None
        font.save(data)
        face = ImageFont.truetype(BytesIO(data.getvalue()), PPEM * SUPERSAMPLE)
        faces.append((face, {char: face.getbbox(char, anchor='ls') for char in characters}))
    min_y = min(box[1] for _, bounds in faces for box in bounds.values())
    max_y = max(box[3] for _, bounds in faces for box in bounds.values())
    dx, dy, shadow_radius, _ = recipe['shadow']
    outer_radius = max(radius for radius, _ in recipe['outline'])
    pad = ceil(max(outer_radius, max(abs(dx), abs(dy)) + shadow_radius) + 1) * SUPERSAMPLE
    baseline = pad - min_y
    height = max_y - min_y + 2 * pad
    variants = []
    for (face, bounds), colors in zip(faces, [recipe['fill'], recipe.get('alt')]):
        layer = {}
        for char in characters:
            metrics = (bounds[char], ceil(face.getlength(char)), pad, baseline, height)
            layer[char] = paint_glyph(char, face, metrics, recipe, colors)
        variants.append(layer)
    return variants, round(baseline / SUPERSAMPLE)


def recolor_edge(image, swatch):
    hue, saturation, value = image.convert('RGB').convert('HSV').split()
    alpha = image.getchannel('A')
    saturated = saturation.point(lambda channel: 255 if channel >= 115 else 0)
    opaque = alpha.point(lambda channel: 255 if channel >= 188 else 0)
    ink_mask = ImageChops.multiply(saturated, opaque)
    mass = hue.histogram(ink_mask)
    if not any(mass):
        return image

    # Recolor the saturated edge ink while preserving the white face, shading
    # and alpha silhouette. Circular averaging keeps reds from wrapping to cyan.
    phases = [2 * pi * index / 256 for index in range(256)]
    center = atan2(sum(weight * sin(angle) for weight, angle in zip(mass, phases)),
                   sum(weight * cos(angle) for weight, angle in zip(mass, phases)))
    typical_hue = round(center * 256 / (2 * pi)) % 256
    _, typical_saturation, typical_value = ImageStat.Stat(
        Image.merge('HSV', (hue, saturation, value)), ink_mask
    ).median
    target_hue, target_saturation, target_value = Image.new('RGB', (1, 1), swatch).convert('HSV').getpixel((0, 0))
    shifted = Image.merge('HSV', (
        hue.point(lambda channel: (channel + target_hue - typical_hue) % 256),
        saturation.point(lambda channel: min(255, max(0, channel + target_saturation - typical_saturation))),
        value.point(lambda channel: min(255, max(0, channel + target_value - typical_value))),
    )).convert('RGB')
    color_mask = saturation.point(lambda channel: round(255 * min(1, max(0, (channel - 26) / 62))))
    result = Image.composite(shifted, image.convert('RGB'), color_mask)
    result.putalpha(alpha)
    return result


def read_color_glyphs(id, font, recipe):
    # Use the numerals' original positions and apply the cover palette when supplied.
    with open_color_lettering(id) as lettering:
        em = max(lettering['sbix'].strikes)
        strike = lettering['sbix'].strikes[em]
        cmap = lettering.getBestCmap()
        units_to_pixels = em / lettering['head'].unitsPerEm
        digits = {}
        for char in GLYPHS[:-1]:
            name = cmap[ord(char)]
            tile = strike.glyphs[name]
            outline = lettering['glyf'][name]
            with Image.open(BytesIO(tile.imageData)) as image:
                rgba = image.convert('RGBA')
            swatch = recipe.get('edgeColors', {}).get(char)
            if swatch:
                rgba = recolor_edge(rgba, swatch)
            left = tile.originOffsetX + round(outline.xMin * units_to_pixels)
            bottom = tile.originOffsetY + round(outline.yMin * units_to_pixels)
            advance = round(lettering['hmtx'][name][0] * units_to_pixels)
            digits[char] = (rgba, left, bottom, advance)

    # The specimens show numerals. Paint a matching period for calendar dates.
    dots, dot_baseline = render_glyphs([font], recipe, '.')
    dot = dots[0]['.']
    scale = em / PPEM
    dot = dot.resize((round(dot.width * scale), round(dot.height * scale)), Image.Resampling.LANCZOS)
    digits['.'] = (dot, 0, round(dot_baseline * scale) - dot.height, dot.width)

    top = max(bottom + image.height for image, _, bottom, _ in digits.values()) + 2
    lower = min(bottom for _, _, bottom, _ in digits.values()) - 2
    layer = {}
    for char, (image, left, bottom, advance) in digits.items():
        assert left >= 0, (id, char, left)
        cell = Image.new('RGBA', (max(advance, left + image.width), top - lower))
        cell.paste(image, (left, top - bottom - image.height))
        layer[char] = cell
    return [layer], top, em


def linear_channel(value):
    value /= 255
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


LINEAR = tuple(linear_channel(i) for i in range(256))


def luminance(rgb):
    r, g, b = rgb[:3]
    return .2126 * LINEAR[r] + .7152 * LINEAR[g] + .0722 * LINEAR[b]


def mix_color(left, right, ratio):
    before, after = ImageColor.getrgb(left), ImageColor.getrgb(right)
    return '#' + bytes(round(a + (b - a) * ratio) for a, b in zip(before, after)).hex()


def date_ink(original, surface, reference):
    background = luminance(ImageColor.getrgb(surface))
    for index in range(11):
        color = mix_color(reference, original, index / 10)
        level = luminance(ImageColor.getrgb(color))
        contrast = (max(level, background) + .05) / (min(level, background) + .05)
        if contrast >= 4.5:
            return color
    return original


def sampled_finish(recipe, reference):
    if not reference:
        return recipe
    ink = reference['ink']
    sample = ImageColor.getrgb(ink)
    # Retain distinct palette stops. Move only nearby pigments toward the actual ink.
    def adjust(color):
        rgb = ImageColor.getrgb(color)
        distance = sum((a - b) ** 2 for a, b in zip(rgb, sample)) ** .5
        return mix_color(color, ink, max(0, .27 * (1 - distance / 122)))

    result = {**recipe, 'fill': [adjust(color) for color in recipe['fill']]}
    result['textureStrength'] = min(1.55, max(.65, .65 + reference['grain'] / 50))
    if 'alt' in recipe:
        result['alt'] = [adjust(color) for color in recipe['alt']]
    return result


def legibility_shadow(variants, background, em):
    ink = ImageColor.getrgb(background)
    surface = luminance(ink)
    opaque = low = edges = low_edges = 0
    for palette in variants:
        for char, glyph in palette.items():
            if char == '.':
                continue
            visible = glyph.getchannel('A').point(lambda coverage: 255 if coverage >= 186 else 0)
            interior = visible.filter(ImageFilter.MinFilter(5 if em >= 168 else 3))
            for rgba, coverage, inner in zip(glyph.getdata(), visible.getdata(), interior.getdata()):
                if not coverage:
                    continue
                value = luminance(rgba)
                close = (max(value, surface) + .05) / (min(value, surface) + .05) < 2.35
                opaque += 1
                low += close
                if not inner:
                    edges += 1
                    low_edges += close
    # A pale center with an existing contrasting outline can already be legible.
    if not opaque or not edges or low / opaque < .60 or low_edges / edges < .52:
        return None

    anchor, opacity = ((22, 31, 52), 145) if surface >= .28 else ((238, 232, 251), 105)
    color = tuple(round(channel * .19 + target * .81) for channel, target in zip(ink, anchor))
    return (*color, opacity)


def put_legibility_shadow(variants, shadow, em):
    blur = em * .022
    offset = round(em * .034)
    side = ceil(blur * 2)
    underneath = side + offset
    painted = []
    for palette in variants:
        layer = {}
        for char, glyph in palette.items():
            canvas = Image.new('RGBA', (glyph.width + 2 * side, glyph.height + side + underneath))
            mask = Image.new('L', canvas.size)
            mask.paste(glyph.getchannel('A'), (side, side + offset))
            mask = mask.filter(ImageFilter.GaussianBlur(blur)).point(lambda value: round(value * shadow[3] / 255))
            put_color(canvas, shadow[:3], mask)
            canvas.alpha_composite(glyph, (side, side))
            layer[char] = canvas
        painted.append(layer)
    return painted


def save_png(image, file, *, keep_colors=False):
    if not keep_colors:
        image = image.quantize(colors=128, method=Image.Quantize.FASTOCTREE)
    image.save(file, format='PNG', optimize=True)


def save_atlas(variants, path, em, *, source_em=PPEM, keep_colors=False):
    if em != source_em:
        variants = [{char: glyph.resize((round(glyph.width * em / source_em), round(glyph.height * em / source_em)),
                                         Image.Resampling.LANCZOS) for char, glyph in layer.items()}
                    for layer in variants]
    cell_width = max(glyph.width for layer in variants for glyph in layer.values()) + 2
    cell_height = variants[0]['0'].height
    group_rows = ceil(len(GLYPHS) / 4)
    sheet = Image.new('RGBA', (cell_width * 4, (cell_height + 2) * group_rows * len(variants)))
    glyphs = []
    for variant, images in enumerate(variants):
        row = {}
        for index, (char, glyph) in enumerate(images.items()):
            x = index % 4 * cell_width + 1
            y = (index // 4 + group_rows * variant) * (cell_height + 2) + 1
            sheet.paste(glyph, (x, y))
            row[char] = [x, y, glyph.width]
        glyphs.append(row)
    save_png(sheet, path, keep_colors=keep_colors)
    return {'em': em, 'width': sheet.width, 'height': sheet.height,
            'glyphHeight': cell_height, 'palettes': glyphs}


def set_color_name(font, name):
    family = 'REDEBUT Cover Color ' + name
    for name_id, value in ((1, family), (3, family + ' 1.0'), (4, family), (6, 'REDEBUTColor-' + name)):
        for platform in ((3, 1, 1033), (1, 0, 0)):
            font['name'].setName(value, name_id, *platform)


def save_flat_font(font, color, path):
    rgb = tuple(value / 255 for value in ImageColor.getrgb(color))
    font['CPAL'] = buildCPAL([[(*rgb, 1)]])
    font['COLR'] = buildCOLR({name: [(name, 0)] for name in font.getBestCmap().values()}, version=0)
    set_color_name(font, path.stem)
    font.flavor = 'woff2'
    font.save(path)


def save_color_font(font, glyphs, baseline, path, *, em=PPEM, keep_colors=False):
    # Raster strikes preserve gradients and print details. The outline table
    # provides glyphs for readers that display only monochrome TrueType outlines.
    strike = Strike(ppem=em, resolution=72)
    for char, image in glyphs.items():
        name = font.getBestCmap()[ord(char)]
        outline = font['glyf'][name]
        image_data = BytesIO()
        save_png(image, image_data, keep_colors=keep_colors)
        strike.glyphs[name] = Glyph(glyphName=name, graphicType='png ', imageData=image_data.getvalue(),
                                    originOffsetX=-round(outline.xMin * em / 1000),
                                    originOffsetY=baseline - image.height - round(outline.yMin * em / 1000))
        font['hmtx'][name] = (round(image.width * 1000 / em), outline.xMin)
    sbix = newTable('sbix')
    sbix.strikes[em] = strike
    font['sbix'] = sbix
    set_color_name(font, path.stem)
    font.flavor = 'woff2'
    font.save(path)


def save_specimen(variants, path, background):
    sample = Image.new('RGB', (980, 355), background)
    labels = ('1', '2', '3', '4', '5', '6', '7', '8', '9', '10')
    layers = [variants[0]] * 5 + [variants[-1]] * 5
    bounds = [(sum(layer[char].width for char in label), layer['0'].height) for label, layer in zip(labels, layers)]
    scale = min(1.63, 176 / max(width for width, _ in bounds), 147 / bounds[0][1])
    for index, label in enumerate(labels):
        images = layers[index]
        strip = Image.new('RGBA', bounds[index])
        x = 0
        for char in label:
            image = images[char]
            strip.paste(image, (x, 0))
            x += image.width
        strip = strip.resize(tuple(round(value * scale) for value in strip.size), Image.Resampling.LANCZOS)
        left = 98 + (index % 5) * 196 - strip.width // 2
        top = 88 + (index // 5) * 178 - strip.height // 2
        sample.paste(strip, (left, top), strip)
    sample.save(path, optimize=True)


def render_colr_glyphs(id, em):
    with open_color_lettering(id) as font:
        font.flavor = None
        data = BytesIO()
        font.save(data)
    face = ImageFont.truetype(BytesIO(data.getvalue()), em)
    bounds = [face.getbbox(char, anchor='ls') for char in GLYPHS]
    baseline = 2 - min(top for _, top, _, _ in bounds)
    height = baseline + max(bottom for _, _, _, bottom in bounds) + 2
    layer = {}
    for char in GLYPHS:
        cell = Image.new('RGBA', (round(face.getlength(char)), height))
        ImageDraw.Draw(cell).text((0, baseline), char, font=face, anchor='ls', embedded_color=True)
        layer[char] = cell
    return [layer]


def build_finishes():
    profiles = read_json(ASSETS / 'covers.json')
    config = read_json(ASSETS / 'finishes.json')
    measured = read_json(ASSETS / 'lettering/reference-fit.json')
    designs = (ROOT / 'src/data/cover-designs.ts').read_text(encoding='utf-8')
    backgrounds = dict(re.findall(r"'([\w-]+)': \['(#[\da-f]+)'", designs))
    atlases = {}
    widget_atlases = {}
    atlas_dir = ASSETS / 'painted'
    widget_dir = ASSETS / 'painted-widget'
    atlas_dir.mkdir(exist_ok=True)
    widget_dir.mkdir(exist_ok=True)

    def open_face(id):
        return TTFont(ASSETS / 'typefaces' / profiles[id]['group'] / f'{id}.woff2', recalcTimestamp=False)

    def color_path(id):
        path = ASSETS / 'color-typefaces' / profiles[id]['group'] / f'{id}.woff2'
        path.parent.mkdir(parents=True, exist_ok=True)
        return path

    inks = {}
    for id, color in config['flat'].items():
        profile = profiles[id]
        shade = date_ink(color, backgrounds[id], measured[id]['ink']) if profile['source'] not in {'born', 'lettered'} else color
        inks[id] = shade
        with open_face(id) as font:
            save_flat_font(font, shade, color_path(id))
            font.flavor = None
            font_bytes = BytesIO()
            font.save(font_bytes)
            from_specimen = ImageFont.truetype(BytesIO(font_bytes.getvalue()), PPEM)
            face_region = {char: from_specimen.getbbox(char, anchor='ls') for char in GLYPHS}
            baseline = 2 - min(bounds[1] for bounds in face_region.values())
            height = baseline + max(bounds[3] for bounds in face_region.values()) + 2
            layer = {}
            for char, (left, _, right, _) in face_region.items():
                x = 2 - min(0, left)
                width = x + max(right, ceil(from_specimen.getlength(char))) + 2
                cell = Image.new('RGBA', (width, height))
                ImageDraw.Draw(cell).text((x, baseline), char, font=from_specimen, anchor='ls', fill=shade, embedded_color=True)
                layer[char] = cell
            relative = Path(profile['group']) / f'{id}.png'
            save_specimen([layer], ASSETS / 'specimens' / relative, backgrounds[id])
    for id, recipe in config['covers'].items():
        if profiles[id]['source'] == 'colr-lettering':
            copyfile(ASSETS / 'lettering' / f'{id}.woff2', color_path(id))
            em = 384
            glyphs = render_colr_glyphs(id, em)
            inks[id] = recipe['ink']
            widget_atlases[id] = save_atlas(glyphs, widget_dir / f'{id}.png', 96, source_em=em, keep_colors=True)
            save_specimen(glyphs, ASSETS / 'specimens' / profiles[id]['group'] / f'{id}.png', backgrounds[id])
            continue
        recipe = sampled_finish(recipe, measured.get(id))
        with open_face(id) as font:
            with open_face(recipe.get('altFace', id)) as other:
                faces = [font, other] if 'alt' in recipe else [font]
                from_specimen = profiles[id]['source'] == 'color-lettering'
                if from_specimen:
                    variants, baseline, em = read_color_glyphs(id, font, recipe)
                else:
                    variants, baseline = render_glyphs(faces, recipe)
                    em = PPEM
                atlases[id] = save_atlas(variants, atlas_dir / f'{id}.png', em, source_em=em, keep_colors=from_specimen)
                shadow = legibility_shadow(variants, backgrounds[id], em)
                widget_glyphs = variants
                if shadow:
                    atlases[id]['shadow'] = '#' + bytes(shadow).hex()
                    widget_glyphs = put_legibility_shadow(variants, shadow, em)
                widget_atlases[id] = save_atlas(widget_glyphs, widget_dir / f'{id}.png', 68, source_em=em)
                for asset_id in [id, *(alias for alias, target in config['aliases'].items() if target == id)]:
                    path = color_path(asset_id)
                    relative = Path(profiles[asset_id]['group']) / f'{asset_id}.png'
                    save_specimen(variants, ASSETS / 'specimens' / relative, backgrounds[asset_id])
                    save_color_font(font, variants[0], baseline, path, em=em, keep_colors=from_specimen)
                    if 'alt' in recipe:
                        save_color_font(other, variants[1], baseline, path.with_stem(path.stem + '-alternate'))
    for file, data in [('painted-glyphs.json', atlases), ('painted-widget-glyphs.json', widget_atlases)]:
        manifest = {'aliases': config['aliases'], 'atlases': data, 'inks': inks}
        (ASSETS / file).write_text(json.dumps(manifest, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'Built color typefaces for {len(profiles)} covers, with layered finishes for {len(atlases) + len(config["aliases"])}.')



if __name__ == '__main__':
    build_finishes()
