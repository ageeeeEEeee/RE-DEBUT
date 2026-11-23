"""Build the original BORN TO BE-inspired date digits and Scriptable masks.

Run with Python 3, FontTools, brotli and Pillow. Coordinates follow the
red numeric specimen made for RE:DEBUT, in a 1000 × 700 design area.
"""
from io import BytesIO
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from PIL import Image, ImageDraw, ImageFont


OUTLINES = {
    '0': 'M 500 0 Q 970 0 970 335 Q 970 700 500 700 Q 30 700 30 335 Q 30 0 500 0 Z '
         'M 500 218 Q 350 218 350 350 Q 350 482 500 482 Q 650 482 650 350 Q 650 218 500 218 Z',
    '1': 'M 75 70 L 370 5 H 700 V 485 H 940 V 695 H 60 V 485 H 350 V 230 L 75 260 Z',
    '2': 'M 64 43 Q 262 0 500 0 Q 966 0 966 207 Q 966 359 673 412 L 451 453 '
         'Q 362 470 332 491 H 958 V 695 H 30 V 587 Q 30 393 285 333 L 593 274 '
         'Q 664 260 664 230 Q 664 194 562 194 Q 315 194 64 250 Z',
    '3': 'M 42 43 Q 238 0 533 0 Q 963 0 963 194 Q 963 302 810 340 Q 972 373 972 503 '
         'Q 972 700 530 700 Q 238 700 32 654 V 469 Q 234 513 524 513 Q 640 513 640 464 '
         'Q 640 423 545 423 H 197 V 276 H 529 Q 629 276 629 234 Q 629 195 514 195 '
         'Q 235 195 42 248 Z',
    '4': 'M 449 5 H 818 V 380 H 975 V 590 H 818 V 695 H 493 V 590 H 25 V 371 Z '
         'M 493 218 L 268 380 H 493 Z',
    '5': 'M 54 5 H 938 V 193 H 357 V 264 H 595 Q 976 264 976 471 Q 976 700 521 700 '
         'Q 253 700 39 662 V 470 Q 243 507 518 507 Q 634 507 634 462 Q 634 425 526 425 '
         'H 54 Z',
    '6': 'M 949 37 V 211 Q 770 178 575 180 Q 376 182 341 291 Q 423 257 608 257 '
         'Q 973 257 973 473 Q 973 700 515 700 Q 28 700 28 365 Q 28 0 552 0 Q 771 0 949 37 Z '
         'M 509 421 Q 331 421 331 470 Q 331 521 509 521 Q 678 521 678 470 Q 678 421 509 421 Z',
    '7': 'M 42 5 H 969 V 183 L 557 695 H 196 L 595 213 H 42 Z',
    '8': 'M 500 0 Q 964 0 964 191 Q 964 299 825 341 Q 975 389 975 511 Q 975 700 500 700 '
         'Q 25 700 25 511 Q 25 389 175 341 Q 36 299 36 191 Q 36 0 500 0 Z '
         'M 500 180 Q 361 180 361 223 Q 361 267 500 267 Q 639 267 639 223 Q 639 180 500 180 Z '
         'M 500 426 Q 350 426 350 469 Q 350 515 500 515 Q 650 515 650 469 Q 650 426 500 426 Z',
    '9': 'M 484 0 Q 971 0 971 335 Q 971 700 449 700 Q 227 700 51 666 V 487 '
         'Q 231 522 431 520 Q 621 518 660 410 Q 574 444 391 444 Q 27 444 27 230 Q 27 0 484 0 Z '
         'M 490 181 Q 321 181 321 229 Q 321 279 490 279 Q 668 279 668 229 Q 668 181 490 181 Z',
    '.': 'M 30 491 H 245 V 695 H 30 Z',
}


def build():
    root = Path(__file__).resolve().parents[1]
    folder = root / 'src/widget/date-digits'
    folder.mkdir(parents=True, exist_ok=True)
    names = {char: 'period' if char == '.' else 'digit' + char for char in OUTLINES}
    metrics = {'.notdef': (1000, 0)}
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    for char, outline in OUTLINES.items():
        pen = TTGlyphPen(None)
        parse_path(outline, TransformPen(Cu2QuPen(pen, 1.0, reverse_direction=True), (1, 0, 0, -1, 0, 700)))
        name = names[char]
        glyphs[name] = pen.glyph()
        glyphs[name].recalcBounds(glyphs)
        metrics[name] = (280 if char == '.' else 1000, glyphs[name].xMin)

    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap({ord(char): name for char, name in names.items()})
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=760, descent=-120)
    builder.setupNameTable({
        'familyName': 'Born Date', 'styleName': 'Black', 'uniqueFontIdentifier': 'REDEBUT Born Date Black 1.0',
        'fullName': 'Born Date Black', 'psName': 'BornDate-Black', 'version': 'Version 1.0'
    })
    builder.setupOS2(sTypoAscender=760, sTypoDescender=-120, usWinAscent=760, usWinDescent=120, usWeightClass=900)
    builder.setupPost()
    builder.setupHead(created=2082844800, modified=2082844800)
    buffer = BytesIO()
    builder.save(buffer)
    font = ImageFont.truetype(BytesIO(buffer.getvalue()), size=100)
    for char in OUTLINES:
        mask = Image.new('RGBA', (28 if char == '.' else 100, 70))
        ImageDraw.Draw(mask).text((0, 70), char, fill='#ffffff', font=font, anchor='ls')
        mask.save(folder / (('dot' if char == '.' else char) + '.png'), optimize=True)
    builder.font.flavor = 'woff2'
    builder.save(root / 'src/assets/fonts/born-date.woff2')


if __name__ == '__main__':
    build()
