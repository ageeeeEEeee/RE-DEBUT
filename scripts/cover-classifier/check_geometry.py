"""Evaluate a locked post-model rim check on synthetic controls and original audit splits."""
import argparse
import base64
import csv
import gzip
import json

import numpy as np
from PIL import Image, ImageOps

from train import HERE, LABELS, describe, find_image, forward, metrics


def inspect_rim(rgb):
    starts = [(0, 0), (36, 0), (72, 0), (0, 36), (72, 36), (0, 72), (36, 72), (72, 72)]
    patches = np.array([rgb[y:y+24, x:x+24] for x, y in starts], dtype=float)
    assert patches.shape == (8, 24, 24, 3)

    def qualifies(matches):
        return matches.sum() >= 6 and matches[[0, 2, 5, 7]].sum() >= 3

    bg = np.median(patches.reshape(-1, 3), axis=0)
    near = np.max(np.abs(patches - bg), axis=3) <= 4
    if qualifies(near.mean(axis=(1, 2)) >= .98):
        return "uniform-border"
    for horizontal in [True, False]:
        planes = patches if horizontal else patches.swapaxes(1, 2)
        peak = np.zeros(8)
        for lag in range(1, 13):
            error = np.abs(planes[:, :, :-lag] - planes[:, :, lag:]).mean(axis=(1, 2, 3))
            if lag >= 3 and qualifies((peak >= 7) & (error <= np.minimum(24, .22 * peak))):
                return "periodic-border"
            peak = np.maximum(peak, error)
    return "network"


def controls():
    # Mathematical silhouettes, a printed lattice and a layered scene; independent of the catalogue.
    y, x = np.indices((384, 384))
    silhouette = (x-200)**2 + (y-143)**2 < 44**2
    coat = ((x-200)/74)**2 + ((y-228)/70)**2 < 1
    motif = ((x + y) // 14) % 2 == 0
    flat = np.full((384,384,3), [211,226,185], np.uint8)
    flat[silhouette] = [178,104,88]
    flat[coat] = [52,83,77]
    diagonal = np.full_like(flat, [211,235,200])
    diagonal[((x - .5*y) % 20) < 6] = [62,108,89]
    diagonal[145:232,92:300] = [211,235,200]
    checks = np.where((((x//16 + y//16) % 2) == 0)[:,:,None], [92,156,192], [212,224,181]).astype(np.uint8)
    checks[silhouette | coat] = [210,93,55]
    scene = np.zeros_like(flat)
    scene[:, :, 0] = 75 + .31 * y + .06 * x
    scene[:, :, 1] = 132 + .11 * y + .06 * x
    scene[:, :, 2] = 200 - .08 * y + .02 * x
    for level, color in enumerate([[146,153,167],[110,125,135],[75,96,103],[61,88,75]]):
        mountain = y > 132 + level * 48 + 18 * np.sin(x / (36+level*5)) + 13 * np.cos(x/(41-level*5)+level)
        for c in range(3):
            field = color[c] + (x*.043 + y*.037 + ((x//5 + y//7 + c)%3)*3)
            scene[:,:,c][mountain] = field[mountain]
    outfit = scene.copy()
    outfit[silhouette] = [210,157,126]
    outfit[coat] = [188,142,125]
    outfit[coat & motif] = [68,37,116]
    return [("solid-portrait", flat, "solid"), ("parallel-lines", diagonal, "texture"),
            ("checks-and-subject", checks, "texture"), ("landscape", scene, "preserve"),
            ("stripes-on-clothing", outfit, "preserve")]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--covers", help="Directory of original images")
    parser.add_argument("--recheck-originals", action="store_true", help="Recompute rim evidence for archived splits")
    args = parser.parse_args()
    from pathlib import Path
    model = json.loads((HERE/"model.json").read_text())
    weights = {k: np.array(v) for k, v in model["weights"].items()}
    table = {"uniform-border": "solid", "periodic-border": "texture"}
    controls_out = []
    reference = []
    for name, raw, expected in controls():
        im = Image.fromarray(raw)
        rgb = np.asarray(im.resize((32,32), Image.Resampling.BILINEAR))
        rim = np.asarray(im.resize((96,96), Image.Resampling.BILINEAR))
        f, m = describe(rgb)
        prob, _ = forward(weights, np.clip((f[None]-model["mean"])/model["std"], -5, 5), m[None])
        neural = LABELS[int(prob[0].argmax())]
        evidence = inspect_rim(rim)
        controls_out.append(dict(id=name, expected=expected, neural=neural, evidence=evidence,
                                 combined=table.get(evidence, neural)))
        reference.append(dict(id=name, rgb32=base64.b64encode(rgb.tobytes()).decode("ascii"),
                              rgb96=base64.b64encode(rim.tobytes()).decode("ascii"),
                              scores=prob[0].tolist(), **{k: controls_out[-1][k] for k in ["evidence", "combined", "expected"]}))
    records = list(csv.DictReader((HERE/"labels.csv").open(encoding="utf8")))
    path = HERE/"rim-evidence.json"
    if args.recheck_originals or args.covers:
        observations = {}
        for row in records:
            with Image.open(find_image(row["id"], Path(args.covers) if args.covers else None)) as im:
                im = ImageOps.exif_transpose(im).convert("RGBA")
                white = Image.new("RGBA", im.size, "white")
                white.alpha_composite(im)
                pixels = np.array(white.convert("RGB").resize((96,96), Image.Resampling.BILINEAR))
            observations[row["id"]] = inspect_rim(pixels)
        path.write_text(json.dumps(observations, indent=2), "utf8")
    else:
        observations = json.loads(path.read_text())
    with np.load(HERE/"features.npz", allow_pickle=False) as pack:
        f, m = pack["features"][:len(records)].astype(float), pack["maps"][:len(records)].astype(float)
        prob, _ = forward(weights, np.clip((f-model["mean"])/model["std"], -5, 5), m)
    report = {"synthetic": controls_out, "splits": {}}
    for split in ["train", "validation", "test"]:
        selected = [i for i, row in enumerate(records) if row["split"] == split]
        y = np.array([LABELS.index(records[i]["strategy"]) for i in selected])
        pred = prob[selected].argmax(axis=1)
        combined = pred.copy()
        changes = []
        for j, i in enumerate(selected):
            row = records[i]
            evidence = observations[row["id"]]
            after = table.get(evidence, LABELS[pred[j]])
            combined[j] = LABELS.index(after)
            if combined[j] != pred[j]:
                changes.append(dict(id=row["id"], evidence=evidence, expected=row["strategy"], original=LABELS[pred[j]], final=after))
        report["splits"][split] = dict(neural=metrics(y,pred), combined=metrics(y,combined), changes=changes)
    (HERE/"geometry-evaluation.json").write_text(json.dumps(report, indent=2), "utf8")
    (HERE/"geometry-parity.json.gz").write_bytes(gzip.compress(json.dumps(reference, separators=(",",":")).encode(), mtime=0))
    print(json.dumps(report["synthetic"], indent=2))
    print({split: v["combined"]["macroF1"] for split, v in report["splits"].items()})


if __name__ == "__main__":
    main()
