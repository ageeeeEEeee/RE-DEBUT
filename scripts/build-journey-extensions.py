"""Compile source-derived paper and gradient fields and downsample all plates for Scriptable."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps


def crop(image, box):
    bounds = tuple(round(value * size) for value, size in zip(box, image.size * 2))
    return np.asarray(image.crop(bounds), dtype=float)


def print_field(image, material):
    height, width = 512, 868
    image = ImageOps.exif_transpose(image).convert('RGB')
    image = image.resize((round(height * image.width / image.height), height), Image.Resampling.LANCZOS)
    sample = crop(image, material['paper'])
    paper_color = np.median(sample, axis=(0, 1))
    # Retain the scanned grain at sleeve scale. Mirror grain at tile edges,
    # avoiding seams without extending type, subjects or their shadows.
    grain = sample - paper_color
    grain = np.concatenate([grain, grain[:, ::-1]], axis=1)
    grain = np.concatenate([grain, grain[::-1]], axis=0)
    field = np.tile(grain, (height // grain.shape[0] + 1, width // grain.shape[1] + 1, 1))[:height, :width]
    if 'margin' in material:
        margin = crop(image, material['margin'])
        row_colors = np.median(margin, axis=1)
        field += row_colors[:, None, :]
    else:
        field += paper_color
    return Image.fromarray(np.clip(np.rint(field), 0, 255).astype('uint8'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--covers', type=Path, default=Path('src/assets/bundled-covers'))
    parser.add_argument('--output', type=Path, default=Path('src/assets/journey-extensions'))
    parser.add_argument('--widgets', type=Path, default=Path('src/widget/artwork/journey-fields'))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    args.widgets.mkdir(parents=True, exist_ok=True)
    manifest = Path(__file__).with_name('journey-extensions.json')
    for record, material in json.loads(manifest.read_text(encoding='utf-8')).items():
        plate = args.output / (record + '.webp')
        if material:
            with Image.open(args.covers / (record + '.jpg')) as source:
                print_field(source, material).save(plate, quality=91, method=6)
        # Null entries use the hand-selected full-size material plate as the master.
        with Image.open(plate) as master:
            master.thumbnail((490, 320), Image.Resampling.LANCZOS)
            master.convert('RGB').save(args.widgets / (record + '.jpg'), quality=87, optimize=True)


if __name__ == '__main__':
    main()
