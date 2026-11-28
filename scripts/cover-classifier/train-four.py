"""Train a four-class convolutional network and export the browser weights.

Input CSV columns: id,label,split,image. Paths are relative to --image-root.
Labels: solid, periodic, irregular, landscape. Test never selects weights.
"""
import argparse
import csv
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from train import describe, forward, gradients, init

LABELS = ('solid', 'periodic', 'irregular', 'landscape')
LAYERS = [('conv1', 36, 12), ('conv2', 108, 12), ('dense1', 138, 24),
          ('dense2', 24, 12), ('out', 12, 4)]
SEED = 3221


def measures(labels, predictions):
    matrix = np.zeros((len(LABELS), len(LABELS)), dtype=int)
    np.add.at(matrix, (labels, predictions), 1)
    f1 = 2 * matrix.diagonal() / np.maximum(1, matrix.sum(0) + matrix.sum(1))
    return {'correct': int(matrix.trace()), 'total': int(matrix.sum()),
            'macroF1': float(f1.mean()), 'classF1': f1.tolist(), 'confusion': matrix.tolist()}


def read_image(path):
    with Image.open(path) as source:
        upright = ImageOps.exif_transpose(source).convert('RGBA')
        backdrop = Image.new('RGBA', upright.size, 'white')
        backdrop.alpha_composite(upright)
        return np.asarray(backdrop.convert('RGB').resize((32, 32), Image.Resampling.BILINEAR))


def train(rows, source):
    examples = []
    for row in rows:
        image = read_image(source / row['image'])
        # Keep all derivatives of an image in its source split.
        variants = [image]
        if row['split'] == 'train':
            variants += [image[:, ::-1], np.clip(image * .84 + 18, 0, 255).astype(np.uint8),
                         np.clip(image[:, ::-1] * 1.06 - 9, 0, 255).astype(np.uint8)]
        for variant in variants:
            examples.append((*describe(variant), LABELS.index(row['label']), row['split']))
    features, maps, labels, splits = (np.asarray(v) for v in zip(*examples))
    train_ids = np.flatnonzero(splits == 'train')
    val_ids = np.flatnonzero(splits == 'validation')
    mean = features[train_ids].mean(axis=0)
    std = np.maximum(.025, features[train_ids].std(axis=0))
    features = np.clip((features - mean) / std, -5, 5)
    class_weights = len(train_ids) / (len(LABELS) * np.bincount(labels[train_ids], minlength=len(LABELS)))
    rng = np.random.default_rng(SEED)
    params = init(rng, LAYERS)
    first, second = [{k: np.zeros_like(value) for k, value in params.items()} for _ in range(2)]
    best, checkpoint, step, history = None, None, 0, []
    for epoch in range(1, 101):
        permutation = rng.permutation(train_ids)
        for start in range(0, len(train_ids), 16):
            batch = permutation[start:start + 16]
            truth = labels[batch]
            probability, cache = forward(params, features[batch], maps[batch])
            probability[np.arange(len(batch)), truth] -= 1
            weights = class_weights[truth]
            step += 1
            for key, grad in gradients(params, cache, probability * weights[:, None] / weights.sum()).items():
                first[key] = .9 * first[key] + .1 * grad
                second[key] = .999 * second[key] + .001 * grad * grad
                params[key] -= .0015 * (first[key] / (1-.9**step)) / (np.sqrt(second[key] / (1-.999**step)) + 1e-8)
        probability, _ = forward(params, features[val_ids], maps[val_ids])
        val = measures(labels[val_ids], probability.argmax(1))
        loss = float(-np.log(np.maximum(probability[np.arange(len(val_ids)), labels[val_ids]], 1e-12)).mean())
        score = (val['macroF1'], -loss)
        history.append({'epoch': epoch, 'valMacroF1': score[0], 'valLoss': loss})
        if best is None or score > best:
            best, checkpoint, selected = score, {k: v.copy() for k, v in params.items()}, epoch
    checkpoints = {'architecture': 'cnn', 'version': 1, 'side': 32, 'labels': LABELS, 'epoch': selected,
                   'mean': mean.tolist(), 'std': std.tolist(), 'weights': {k: v.tolist() for k,v in checkpoint.items()}}
    results = {'seed': SEED, 'labels': LABELS, 'epoch': selected, 'trainOriginals': sum(r['split']=='train' for r in rows),
               'trainWithAugmentation': len(train_ids), 'history': history}
    for split in ('validation', 'test'):
        subset = np.flatnonzero(splits == split)
        if len(subset):
            probability, _ = forward(checkpoint, features[subset], maps[subset])
            results[split] = measures(labels[subset], probability.argmax(1))
    # Fixed RGB input permits an exact comparison with the browser implementation.
    y, x, c = np.indices((32, 32, 3))
    rgb = ((17*x + 3*y + c*31 + ((x//7 + y//5) % 2)*50) % 256).astype(np.uint8)
    f, m = describe(rgb)
    prob, _ = forward(checkpoint, np.clip((f[None] - mean)/std, -5, 5), m[None])
    results['parity'] = prob[0].tolist()
    return checkpoints, results


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('--image-root', type=Path, default=Path.cwd())
    parser.add_argument('--output', type=Path, default=Path(__file__).parent)
    args = parser.parse_args()
    with args.manifest.open(encoding='utf-8-sig', newline='') as manifest:
        rows = list(csv.DictReader(manifest))
    model, evaluation = train(rows, args.image_root)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output/'four-model.json').write_text(json.dumps(model, separators=(',', ':')),encoding='utf8')
    (args.output/'four-evaluation.json').write_text(json.dumps(evaluation, indent=2)+'\n',encoding='utf8')
    for key in ('trainOriginals','epoch','validation','test'):
        print(key, evaluation.get(key))
