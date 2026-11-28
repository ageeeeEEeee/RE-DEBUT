"""Train and export two small neural networks from local, reviewed cover images."""
import argparse
import csv
import itertools
import json
import platform
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent.parent
LABELS = ["solid", "texture", "preserve"]
SEED = 3221


def find_image(key, directory):
    workspace = PROJECT.parent.parent / "work"
    for root in [directory, PROJECT / "src/assets/bundled-covers", workspace / "lettering-reference-covers",
                 workspace / "ive-aespa", workspace / "izna-covers"]:
        if root:
            for stem in [key, key.removeprefix("izna-") if root.name == "izna-covers" else key]:
                for suffix in [".jpg", ".png", ".image", ".original", ".webp", ".jpeg"]:
                    path = root / (stem + suffix)
                    if path.is_file():
                        return path
    raise FileNotFoundError(key + ": supply originals in --covers")


def describe(image):
    """Spatial edge uniformity, edge/interior difference, texture and low-res feature map."""
    a = image.astype(np.int16)
    strips = [a[:3], a[-3:], a[:, :3], a[:, -3:]]
    perimeter = np.concatenate([s.reshape(-1, 3) for s in strips])
    seeds = perimeter[::12]
    near = np.abs(perimeter[None] - seeds[:, None]).max(axis=2) <= 18
    bg = seeds[np.argmax(near.sum(axis=1))]
    diff = np.abs(a - bg).max(axis=2) / 255
    light = a.mean(axis=2) / 255
    gx = np.abs(np.diff(a, axis=1, append=a[:, -1:])).mean(axis=2) / 255
    gy = np.abs(np.diff(a, axis=0, append=a[-1:])).mean(axis=2) / 255
    activity = (gx + gy) * .5
    masks = [np.s_[:3, :], np.s_[-3:, :], np.s_[:, :3], np.s_[:, -3:],
             np.s_[:, :], np.s_[8:24, 8:24]]
    features = []
    for region in masks:
        d = diff[region]
        g = activity[region]
        features.extend([(d <= 18 / 255).mean(), d.mean(), g.mean(), (g > .06).mean()])
    for lag in [2, 4, 8]:
        features.extend([np.abs(light[lag:, :] - light[:-lag, :]).mean(),
                         np.abs(light[:, lag:] - light[:, :-lag]).mean()])
    spatial = np.stack([light, diff, gx, gy], axis=2).reshape(16, 2, 16, 2, 4).mean(axis=(1, 3))
    return np.asarray(features), spatial


def patches(x):
    windows = np.lib.stride_tricks.sliding_window_view(x, (3, 3), axis=(1, 2))[:, ::2, ::2]
    return windows.transpose(0, 1, 2, 4, 5, 3).reshape(*windows.shape[:3], -1)


def init(rng, dims):
    params = {}
    for name, n_in, n_out in dims:
        params[name] = rng.normal(0, (2 / n_in) ** .5, (n_in, n_out))
        params[name + "b"] = np.zeros(n_out)
    return params


def forward(params, f, image):
    cache = []
    x = image
    for layer in ["conv1", "conv2"]:
        if layer in params:
            cols = patches(x)
            z = np.maximum(0, cols @ params[layer] + params[layer + "b"])
            cache.append((layer, x, cols, z))
            x = z
    if cache:
        f = np.concatenate([f, x.reshape(len(x), -1)], axis=1)
    for layer in ["dense1", "dense2", "out"]:
        z = f @ params[layer] + params[layer + "b"]
        if layer != "out":
            z = np.maximum(0, z)
        cache.append((layer, f, None, z))
        f = z
    exp = np.exp(f - f.max(axis=1, keepdims=True))
    return exp / exp.sum(axis=1, keepdims=True), cache


def gradients(params, cache, delta):
    grads = {}
    for name, inp, cols, z in reversed(cache):
        if cols is not None and delta.ndim == 2:
            delta = delta[:, -np.prod(z.shape[1:]):].reshape(z.shape)
        if name != "out":
            delta = delta * (z > 0)
        flat = delta.reshape(-1, delta.shape[-1])
        source = inp if cols is None else cols
        grads[name] = source.reshape(len(flat), -1).T @ flat + 1e-4 * params[name]
        grads[name+"b"] = flat.sum(axis=0)
        delta = delta @ params[name].T
        if cols is not None and name != "conv1":
            dh, dw = z.shape[1:3]
            scattered = np.zeros_like(inp)
            blocks = delta.reshape(*z.shape[:3], 3, 3, inp.shape[-1])
            for r, c in itertools.product(range(3), repeat=2):
                scattered[:, r:r+dh*2:2, c:c+dw*2:2] += blocks[:, :, :, r, c]
            delta = scattered
    return grads


def metrics(labels, predictions):
    matrix = np.zeros((3, 3), dtype=int)
    np.add.at(matrix, (labels, predictions), 1)
    denom = matrix.sum(axis=0) + matrix.sum(axis=1)
    f1 = 2 * matrix.diagonal() / np.maximum(1, denom)
    return dict(accuracy=float(np.mean(labels == predictions)), macroF1=float(np.mean(f1)),
                classF1=f1.tolist(), confusion=matrix.tolist())


def train(arch, features, maps, labels, splits):
    train_ids = np.flatnonzero(splits == "train")
    val_ids = np.flatnonzero(splits == "validation")
    mu = features[train_ids].mean(axis=0)
    sd = np.maximum(features[train_ids].std(axis=0), .025)
    normalized = np.clip((features - mu) / sd, -5, 5)
    rng = np.random.default_rng(SEED)
    cnn = arch == "cnn"
    dims = ([("conv1", 36, 8), ("conv2", 72, 8)] if cnn else [])
    dims += [("dense1", features.shape[1] + (72 if cnn else 0), 24), ("dense2", 24, 12), ("out", 12, 3)]
    params = init(rng, dims)
    moments = [{k: np.zeros_like(v) for k, v in params.items()} for _ in range(2)]
    class_weights = len(train_ids) / (3 * np.bincount(labels[train_ids], minlength=3))
    best, best_params, step = None, None, 0
    for epoch in range(1, 101):
        perm = rng.permutation(train_ids)
        for start in range(0, len(perm), 16):
            batch = perm[start:start+16]
            truth = labels[batch]
            prob, cache = forward(params, normalized[batch], maps[batch])
            delta = prob.copy()
            delta[np.arange(len(truth)), truth] -= 1
            weights = class_weights[truth]
            grads = gradients(params, cache, delta * weights[:, None] / weights.sum())
            step += 1
            for k, g in grads.items():
                m, v = moments[0][k], moments[1][k]
                m *= .9
                m += .1 * g
                v *= .999
                v += .001 * g * g
                params[k] -= .002 * (m / (1-.9**step)) / (np.sqrt(v / (1-.999**step)) + 1e-8)
        val, _ = forward(params, normalized[val_ids], maps[val_ids])
        score = metrics(labels[val_ids], val.argmax(axis=1))["macroF1"]
        loss = -np.log(np.maximum(val[np.arange(len(val)), labels[val_ids]], 1e-12)).mean()
        key = (score, -loss)
        if best is None or key > best:
            best = key
            best_params = {k: v.copy() for k, v in params.items()}
            best_epoch = epoch
    all_probs, _ = forward(best_params, normalized, maps)
    return dict(mean=mu.tolist(), std=sd.tolist(), architecture=arch, epoch=best_epoch,
                weights={k: v.tolist() for k, v in best_params.items()}), all_probs


def extract(records, covers):
    images, features, maps, splits, labels = [], [], [], [], []
    for row in records:
        with Image.open(find_image(row["id"], covers)) as im:
            cover = ImageOps.exif_transpose(im).convert("RGBA")
            white = Image.new("RGBA", cover.size, "white")
            white.alpha_composite(cover)
            rgb = np.array(white.convert("RGB").resize((32, 32), Image.Resampling.BILINEAR))
        images.append(rgb)
        f, spatial = describe(rgb)
        features.append(f)
        maps.append(spatial)
        labels.append(LABELS.index(row["strategy"]))
        splits.append(row["split"])
    # Only originals are used in validation/test. Augment after partitioning by artist.
    for i, img in enumerate(images):
        if splits[i] == "train":
            for alt in [img[:, ::-1], img[:, :, ::-1], img[:, ::-1, ::-1]]:
                f, spatial = describe(alt)
                features.append(f)
                maps.append(spatial)
                splits.append("train")
                labels.append(labels[i])
    return {"features": np.array(features, dtype=np.float32), "maps": np.array(maps, dtype=np.float32),
            "labels": np.asarray(labels), "splits": np.asarray(splits)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--covers", type=Path, help="Original images named by catalog ID")
    parser.add_argument("--rebuild-features", action="store_true", help="Recompute the feature archive from originals")
    parser.add_argument("--dataset", type=Path, default=HERE/"features.npz")
    args = parser.parse_args()
    records = list(csv.DictReader((HERE / "labels.csv").open(encoding="utf8")))
    ids = [row["id"] for row in records]
    if args.rebuild_features or args.covers:
        np.savez_compressed(args.dataset, ids=ids, **extract(records, args.covers))
    with np.load(args.dataset, allow_pickle=False) as source:
        if source["ids"].tolist() != ids:
            raise ValueError("Feature archive and labels.csv differ in content/order")
        features, maps = source["features"].astype(float), source["maps"].astype(float)
        labels, splits = source["labels"], source["splits"]
    expected = [(LABELS.index(row["strategy"]), row["split"]) for row in records]
    if expected != list(zip(labels[:len(records)], splits[:len(records)])):
        raise ValueError("Rebuild features after changing training labels or partitions.")
    models = {}
    report = {"seed": SEED, "originals": len(records), "labels": LABELS, "splits": {}, "metrics": {}}
    original_split = splits[:len(records)]
    for part in ["train", "validation", "test"]:
        subset = np.flatnonzero(original_split == part)
        report["splits"][part] = dict(artists=sorted({records[i]["artist"] for i in subset}),
                                      counts=np.bincount(labels[subset], minlength=3).tolist())
    # Fixed interpretive baseline; all thresholds precede training.
    side_match = np.sort(features[:, [0, 4, 8, 12]], axis=1)
    foreground = np.where((side_match[:, 1] > .76) & (features[:, 16] > .32), 0,
                          np.where((features[:, 18] < .045) & (features[:, 16] > .09), 1, 2))
    preds = {"rules": foreground}
    probas = {}
    for arch in ["mlp", "cnn"]:
        model, prob = train(arch, features, maps, labels, splits)
        models[arch], probas[arch], preds[arch] = model, prob, prob.argmax(axis=1)
    for arch, pred in preds.items():
        report["metrics"][arch] = {part: metrics(labels[ids], pred[ids]) for part in ["train", "validation", "test"]
                                   if len(ids := np.flatnonzero(original_split == part))}
    # Choose exclusively by validation macro F1, favouring the smaller model for a tie.
    selected = max(models, key=lambda k: report["metrics"][k]["validation"]["macroF1"])
    model, prob = models[selected], probas[selected]
    model.update(labels=LABELS, version=1, side=32)
    # Conservative review threshold, derived exclusively from validation. No fixed score
    # is advertised as a calibrated probability of correctness.
    val = np.flatnonzero(original_split == "validation")
    model["threshold"] = 1.0
    for threshold in [.55, .60, .65, .70, .75, .80, .85, .90, .95]:
        chosen = val[prob[val].max(axis=1) >= threshold]
        if len(chosen) >= 5 and np.mean(preds[selected][chosen] == labels[chosen]) >= .80:
            model["threshold"] = threshold
            break
    report.update(deployed=selected, selected_epochs={k: m["epoch"] for k, m in models.items()},
                  review_threshold=model["threshold"], validation_review_rule="at least five accepted, at least 80% correct; else review all")
    test = np.flatnonzero(original_split == "test")
    accepted = test[prob[test].max(axis=1) >= model["threshold"]]
    report["test_auto_accept"] = dict(total=len(test), accepted=len(accepted),
                                      correct=int((preds[selected][accepted] == labels[accepted]).sum()))
    report["unseen_artist_predictions"] = [dict(id=records[i]["id"], expected=LABELS[labels[i]],
                                            scores=prob[i].round(6).tolist(), suggested=LABELS[preds[selected][i]]) for i in test]
    # Single-cover CPU model latency from cached features, excluding image decoding and feature extraction.
    timings = []
    p = {k: np.asarray(v) for k, v in model["weights"].items()}
    for i in range(60):
        row = test[i % len(test)]
        f, m = features[row], maps[row]
        start = time.perf_counter()
        forward(p, np.clip((f[None] - model["mean"]) / model["std"], -5, 5), m[None])
        timings.append((time.perf_counter() - start) * 1e3)
    report["python_cpu_ms"] = dict(median=float(np.median(timings)), repeats=len(timings), includes="standardization and neural forward pass only",
                                    platform=platform.machine(), python=platform.python_version(), numpy=np.__version__)
    (HERE / "model.json").write_text(json.dumps(model, separators=(",", ":")), "utf8")
    (HERE / "evaluation.json").write_text(json.dumps(report, indent=2), "utf8")
    # Deterministic generated inputs avoid distributing new image assets with the model.
    probes = []
    for seed in [2, 17, 221]:
        y, x, ch = np.indices((32, 32, 3))
        demo = ((x * seed + y * 3 + ch * 31 + ((x // 7 + y // 5) % 2) * 50) % 256).astype(np.uint8)
        f, m = describe(demo)
        pred, _ = forward(p, np.clip((f[None] - model["mean"]) / model["std"], -5, 5), m[None])
        probes.append(dict(seed=seed, scores=pred[0].tolist()))
    (HERE / "parity.json").write_text(json.dumps(probes, indent=2), "utf8")
    print(json.dumps({k: report[k] for k in ["splits", "deployed", "review_threshold", "metrics", "test_auto_accept"]}, indent=2))


if __name__ == "__main__":
    main()
