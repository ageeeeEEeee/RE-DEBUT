
"""Build the cover-specific numeral fonts, 1–10 specimens, and Scriptable outlines.

Requires FontTools, Brotli and Pillow. Original source fonts are cached outside
the generated assets. On a cache miss they are fetched from the pinned URLs.
"""
import argparse
from io import BytesIO
import json
from math import tan, radians
from pathlib import Path
import re
from urllib.request import urlopen

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

from build_date_finishes import build_finishes, open_color_lettering

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'src/assets/fonts/cover-dates'
DIGITS = '0123456789.'
FONT_NAMES = {char: 'period' if char == '.' else f'digit{char}' for char in DIGITS}
MAC_EPOCH = 2082844800

# Two ASCII characters per coordinate. Quantization affects only the widget copy.
ENCODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


class WidgetPen(BasePen):
    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.commands = []

    def emit(self, op, *points):
        self.commands.append(op)
        for x, y in points:
            for pos in (x, y):
                units = round(pos / 4) + 512
                assert 0 <= units < 4096, pos
                self.commands.append(ENCODE[units // 64] + ENCODE[units % 64])

    def _moveTo(self, point):
        self.emit('m', point)

    def _lineTo(self, point):
        self.emit('l', point)

    def _qCurveToOne(self, control, point):
        self.emit('q', point, control)

    def _closePath(self):
        self.emit('z')


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def source_font(entry, cache):
    path = cache / entry['file']
    if not path.exists():
        with urlopen(entry['url'], timeout=35) as response:
            data = response.read()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return TTFont(path)


def read_lettered(id, source):
    outlines = read_json(ASSETS / 'lettering' / f'{id}.json')
    recordings = {}
    for char, shape in outlines.items():
        pen = RecordingPen()
        if source == 'born':
            parse_path(shape, TransformPen(pen, (1, 0, 0, -1, 0, 700)))
        else:
            scale = 700 / (shape['height'] - 6) if char != '.' else 700 / 286
            for path, (x, y) in shape['paths']:
                parse_path(path, TransformPen(pen, (scale, 0, 0, -scale, x * scale, (shape['height'] - y - 3) * scale)))
        recordings[char] = pen
    return recordings


def read_color_outlines(id, period):
    with open_color_lettering(id) as font:
        glyphs = font.getGlyphSet()
        cmap = font.getBestCmap()
        recordings = {}
        for char in DIGITS[:-1]:
            pen = DecomposingRecordingPen(glyphs)
            glyphs[cmap[ord(char)]].draw(pen)
            recordings[char] = pen
    dot = RecordingPen()
    parse_path(period, dot)
    recordings['.'] = dot
    return recordings


def read_source_numerals(profile, entry, cache):
    with source_font(entry, cache) as font:
        cache_location = {}
        if 'fvar' in font:
            for axis in font['fvar'].axes:
                default = axis.defaultValue
                value = {
                    'wght': profile['weight'],
                    'opsz': 42,
                    'SOFT': 55,
                    'WONK': 1,
                }.get(axis.axisTag, default)
                cache_location[axis.axisTag] = min(axis.maxValue, max(axis.minValue, value))
        glyphs = font.getGlyphSet(location=cache_location or None)
        cmap = font.getBestCmap()
        recordings = {}
        for char in DIGITS:
            name = cmap[ord(char)]
            pen = DecomposingRecordingPen(glyphs)
            glyphs[name].draw(pen)
            recordings[char] = pen
        copyright_notice = font['name'].getDebugName(0) or ''
        return recordings, copyright_notice


def bounds_of(recording, transform=(1, 0, 0, 1, 0, 0)):
    pen = BoundsPen(None)
    recording.replay(TransformPen(pen, transform))
    return pen.bounds


def source_entry(sources, profile):
    available = sources[profile['source']]
    italic = bool(profile.get('italic'))
    matching = (key for key in available if key.endswith('i') == italic)
    # A variable font uses the measured weight even if the cached file is keyed by a nearby weight.
    nearest = min(matching, key=lambda key: abs(int(key.rstrip('i')) - profile['weight']))
    return available[nearest]


def cover_fit(profile, reference):
    if not reference or profile['source'] in {'born', 'lettered', 'color-lettering'}:
        return profile
    result = {**profile, 'width': profile['width'] * reference['width'], 'tilt': profile['tilt'] + reference['tilt']}
    result['weight'] = profile['weight'] + reference['weight']
    return result


def printed_digit(spec):
    outline = RecordingPen()
    size = 700 / spec['height']
    for path, x, y in spec['paths']:
        parse_path(path, TransformPen(outline, (size, 0, 0, -size, (x - 2) * size, (spec['height'] + 2 - y) * size)))
    return outline


def build_face(id, profile, sources, cache, reference=None, traced=None):
    if profile['source'] == 'colr-lettering':
        # Preserve the lettering's own bearings, overshoots, advances and punctuation.
        font = open_color_lettering(id)
        del font['COLR'], font['CPAL']
        numerals = subset.Subsetter()
        numerals.populate(text=DIGITS + ' ')
        numerals.subset(font)
        names = font['name']
        for record in names.names:
            if record.nameID in (1, 3, 4, 6):
                names.setName(record.toUnicode() + ('-Ink' if record.nameID in (3, 6) else ' Ink'),
                              record.nameID, record.platformID, record.platEncID, record.langID)
        font.flavor = None
        return font, widget_outlines(font)
    profile = cover_fit(profile, reference)
    source = profile['source']
    is_original = source in {'born', 'lettered', 'color-lettering'}
    if is_original:
        if source == 'color-lettering':
            recordings = read_color_outlines(id, profile['periodOutline'])
        else:
            recordings = read_lettered(id, source)
        copyright_notice = 'RE:DEBUT contributors'
        license_name = 'MIT'
        license_url = 'https://github.com/ageeeeEEeee/RE-DEBUT/blob/main/LICENSE'
        substitute_italic = False
    else:
        entry = source_entry(sources, profile)
        recordings, copyright_notice = read_source_numerals(profile, entry, cache)
        apache = '/apache/' in entry['url']
        license_name = 'Apache License 2.0' if apache else 'SIL Open Font License 1.1'
        license_url = 'https://www.apache.org/licenses/LICENSE-2.0' if apache else 'https://openfontlicense.org/open-font-license-official-text/'
        substitute_italic = entry.get('simulateItalic', False)

    _, zero_bottom, _, zero_top = bounds_of(recordings['0'])
    vertical_scale = 1 if is_original else 700 / (zero_top - zero_bottom)
    horizontal_scale = vertical_scale * profile['width']
    slant = vertical_scale * tan(radians(profile['tilt'] + (10 if substitute_italic else 0)))
    baseline = 0 if is_original else -zero_bottom
    transform = (horizontal_scale, 0, slant, vertical_scale, 0, baseline * vertical_scale)
    spacing = profile['spacing']
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    metrics = {'.notdef': (650, 0)}
    for char in DIGITS:
        if traced and char in traced:
            recording = printed_digit(traced[char])
            matrix = (1, 0, 0, 1, 0, 0)
        else:
            recording = recordings[char]
            matrix = transform
        left, _, right, _ = bounds_of(recording, matrix)
        pen = TTGlyphPen(None)
        if source == 'born':
            shift = 0
            advance = 280 if char == '.' else 1000
        else:
            shift = spacing / 2 - left
            advance = round(right - left + spacing)
        recording.replay(TransformPen(Cu2QuPen(pen, 0.9), (*matrix[:4], shift, matrix[5])))
        name = FONT_NAMES[char]
        glyphs[name] = pen.glyph()
        glyphs[name].recalcBounds(glyphs)
        metrics[name] = advance, glyphs[name].xMin

    # Use each face's true extents in the widget to protect swashes and descenders.
    top = max(glyphs[name].yMax for name in FONT_NAMES.values())
    bottom = min(glyphs[name].yMin for name in FONT_NAMES.values())
    face = FontBuilder(1000, isTTF=True)
    face.setupHead(created=MAC_EPOCH, modified=MAC_EPOCH)
    face.setupGlyphOrder(list(glyphs))
    face.setupCharacterMap({ord(char): name for char, name in FONT_NAMES.items()})
    face.setupGlyf(glyphs)
    face.setupHorizontalMetrics(metrics)
    ascent = max(820, top)
    descent = min(-110, bottom)
    face.setupHorizontalHeader(ascent=ascent, descent=descent)
    family = f'REDEBUT Cover Date {id}'
    face.setupNameTable({
        'familyName': family, 'styleName': 'Regular', 'uniqueFontIdentifier': family + ' 1.0',
        'fullName': family, 'psName': 'REDEBUTCoverDate-' + id, 'version': 'Version 1.0',
        'copyright': copyright_notice, 'licenseDescription': license_name, 'licenseInfoURL': license_url,
    })
    face.setupOS2(sTypoAscender=ascent, sTypoDescender=descent, usWinAscent=ascent, usWinDescent=-descent)
    face.setupPost()

    return face.font, widget_outlines(face.font)


def widget_outlines(font):
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    outlines = font['glyf']
    widget_glyphs = {}
    for char in DIGITS:
        name = cmap[ord(char)]
        pen = WidgetPen(glyph_set)
        glyph_set[name].draw(pen)
        widget_glyphs[char] = [font['hmtx'][name][0], ''.join(pen.commands)]
    top = max(outlines[cmap[ord(char)]].yMax for char in DIGITS)
    bottom = min(outlines[cmap[ord(char)]].yMin for char in DIGITS)
    return top + 2, bottom - 2, widget_glyphs


def specimen(font, path, background, ink):
    width, height = 980, 355
    canvas = Image.new('RGB', (width, height), background)
    pen = ImageDraw.Draw(canvas)
    labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
    sample_size = 154
    face = ImageFont.truetype(BytesIO(font), sample_size)
    boxes = [pen.textbbox((0, 0), label, font=face, anchor='ls') for label in labels]
    max_width = max(right - left for left, _, right, _ in boxes)
    min_y = min(box[1] for box in boxes)
    max_y = max(box[3] for box in boxes)
    scale = min(1, 172 / max_width, 138 / (max_y - min_y))
    if scale < 1:
        face = ImageFont.truetype(BytesIO(font), int(sample_size * scale))
        boxes = [pen.textbbox((0, 0), label, font=face, anchor='ls') for label in labels]
        min_y = min(box[1] for box in boxes)
        max_y = max(box[3] for box in boxes)
    for index, (label, (left, _, right, _)) in enumerate(zip(labels, boxes)):
        center_x = 98 + index % 5 * 196
        center_y = 89 + index // 5 * 177
        baseline = center_y - (min_y + max_y) / 2
        pen.text((round(center_x - (right + left) / 2), round(baseline)), label, font=face, fill=ink, anchor='ls')
    canvas.save(path, optimize=True)


def build(cache):
    profiles = read_json(ASSETS / 'covers.json')
    sources = read_json(ASSETS / 'sources.json')
    flat_finishes = read_json(ASSETS / 'finishes.json')['flat']
    measurements = read_json(ASSETS / 'lettering/reference-fit.json')
    printed = read_json(ASSETS / 'lettering/reference-digit-outlines.json')
    design_file = (ROOT / 'src/data/cover-designs.ts').read_text(encoding='utf-8')
    designs = dict((id, (bg, ink)) for id, bg, ink in re.findall(r"'([\w-]+)': \['(#[\da-f]+)', '(#[\da-f]+)'", design_file))
    assert profiles.keys() == designs.keys()
    css = ['/* Generated by scripts/build-cover-date-fonts.py */']
    widget = {}
    for id, profile in profiles.items():
        relative = f"{profile['group']}/{id}"
        font_path = ASSETS / 'typefaces' / (relative + '.woff2')
        sample_path = ASSETS / 'specimens' / (relative + '.png')
        for file in (font_path, sample_path):
            file.parent.mkdir(parents=True, exist_ok=True)

        font, widget[id] = build_face(id, profile, sources, cache, measurements.get(id), printed.get(id))
        ttf = BytesIO()
        font.save(ttf)
        background, ink = designs[id]
        specimen(ttf.getvalue(), sample_path, background, ink)
        font.flavor = 'woff2'
        font.save(font_path)
        family = f'REDEBUT Cover Date {id}'
        top, bottom, _ = widget[id]
        leading = max(.94, (top - bottom + 20) / 1000)
        css.append(
            "@font-face {\n"
            f"  font-family: '{family}';\n"
            f"  src: url('./typefaces/{relative}.woff2') format('woff2');\n"
            "  font-display: swap;\n"
            "  unicode-range: U+002E, U+0030-0039;\n"
            "}\n"
            f'.cover[data-date-cover="{id}"] {{ --cover-date-face: "{family}"; --cover-date-leading: {leading:.3f}; }}'
        )
        if id in flat_finishes or profile['source'] == 'colr-lettering':
            color_family = family + ' Color'
            css.append(
                "@font-face {\n"
                f"  font-family: '{color_family}';\n"
                f"  src: url('./color-typefaces/{relative}.woff2') format('woff2');\n"
                "  font-display: swap;\n"
                "  unicode-range: U+002E, U+0030-0039;\n"
                "}\n"
                f'.cover--original[data-date-cover="{id}"] {{ --cover-date-face: "{color_family}"; }}'
            )
    (ASSETS / 'faces.css').write_text('\n\n'.join(css) + '\n', encoding='utf-8')
    rows = (json.dumps(id) + ':' + json.dumps(value, separators=(',', ':')) for id, value in widget.items())
    (ASSETS / 'widget-outlines.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n', encoding='utf-8')
    print(f'Built {len(profiles)} cover typefaces and specimens.')
    build_finishes()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=ROOT / '.cover-date-fonts.local')
    build(parser.parse_args().cache)
