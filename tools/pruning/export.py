# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["torch>=2.2", "torchvision>=0.17", "numpy>=1.26"]
#
# [[tool.uv.index]]
# name = "pytorch-cu128"
# url = "https://download.pytorch.org/whl/cu128"
# explicit = true
#
# [tool.uv.sources]
# torch = { index = "pytorch-cu128" }
# torchvision = { index = "pytorch-cu128" }
# ///
"""Retrains the Pruning Lab's students with Russel's own KD code, then exports them for the browser.

    uv run tools/pruning/export.py

It runs train_teacher.py's recipe and run_experiments.py's Runner unchanged (same seeds, epochs, T=4,
alpha=0.9, IHT ramp 0.5), only saving every model, into a separate results_site/ folder.
Output, in public/pruning/:
  manifest.json   budgets, full-test-set accuracy (10,000 images) per model, image labels
  images.bin      200 Fashion-MNIST test images, 20 per class, raw uint8 28x28
  <model>.bin     per layer: u8 format (0 dense, 1 sparse), f32 bias[out], then
                  dense: f16 W[out*in]  |  sparse: u32 nnz, u32 idx[nnz] (row-major), f16 val[nnz]
"""

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

SITE = Path(__file__).resolve().parents[2]
KD = SITE / "tools" / ".kd" / "kd"
OUT = SITE / "public" / "pruning"
RESULTS = "results_site"
BUDGETS = [0.2, 0.05, 0.02, 0.01]

sys.path.insert(0, str(KD))
os.chdir(KD)

import torch  # noqa: E402
from torchvision import datasets  # noqa: E402

from run_experiments import Runner  # noqa: E402
from src.solvers import HardBudget  # noqa: E402


def runner_args() -> argparse.Namespace:
    # The defaults of run_experiments.py's own argument parser.
    return argparse.Namespace(
        dataset="fashion", epochs=20, ft_epochs=5, lr=0.05, ft_lr=0.01, beta=0.9, batch_size=128,
        T=4.0, alpha=0.9, ramp=0.5, seed=0, out=RESULTS, overwrite=False, no_backtrack=False,
    )


def write_model(name: str, out_path: Path):
    state = torch.load(Path(RESULTS) / "models" / f"{name}.pt", map_location="cpu")
    chunks = []
    for i in range(3):
        w = state[f"layers.{i}.weight"].numpy().astype(np.float32)
        b = state[f"layers.{i}.bias"].numpy().astype(np.float32)
        flat = w.reshape(-1)
        nz = np.flatnonzero(flat)
        sparse = len(nz) < 0.5 * flat.size
        chunks.append(np.array([1 if sparse else 0], dtype=np.uint8).tobytes())
        chunks.append(b.tobytes())
        if sparse:
            chunks.append(np.array([len(nz)], dtype=np.uint32).tobytes())
            chunks.append(nz.astype(np.uint32).tobytes())
            chunks.append(flat[nz].astype(np.float16).tobytes())
        else:
            chunks.append(flat.astype(np.float16).tobytes())
    out_path.write_bytes(b"".join(chunks))


def main():
    if not (Path(RESULTS) / "teacher_fashion.pt").exists():
        subprocess.run([sys.executable, "train_teacher.py", "--out", RESULTS], check=True)

    r = Runner(runner_args())
    r.run("dense_kd", "dense_kd", save_model=True)
    for f in BUDGETS:
        k = int(f * r.d)
        r.run(f"iht_kd_{f}", "iht_kd", lambda k=k: HardBudget(k, None, 0.5), budget=f, save_model=True)
        r.run(f"prune_kd_{f}", "prune_kd", init_from="dense_kd", prune_frac=f, budget=f, save_model=True)

    OUT.mkdir(parents=True, exist_ok=True)
    models = []
    for name in ["dense_kd"] + [f"{m}_{f}" for f in BUDGETS for m in ("iht_kd", "prune_kd")]:
        run = json.loads((Path(RESULTS) / "runs" / f"{name}.json").read_text())
        write_model(name, OUT / f"{name}.bin")
        models.append({
            "name": name,
            "method": "dense" if name == "dense_kd" else name.split("_")[0],
            "budget": 1.0 if name == "dense_kd" else run["budget"],
            "nnz": run["size"]["nnz_weights"],
            "testAcc": run["test_acc"],
            "bytes": (OUT / f"{name}.bin").stat().st_size,
        })
        print(f"{name:16s} nnz {run['size']['nnz_weights']:7d}  test {100 * run['test_acc']:.2f}%")

    # 20 test images per class, chosen deterministically, stored raw (normalised in the browser).
    test = datasets.FashionMNIST("data", train=False, download=True)
    labels = test.targets.numpy()
    pick = np.concatenate([np.flatnonzero(labels == c)[:20] for c in range(10)])
    (OUT / "images.bin").write_bytes(test.data.numpy()[pick].astype(np.uint8).tobytes())

    manifest = {
        "note": "Retrained for this page with Russel's own code and settings (run_experiments.py defaults, seed 0).",
        "source": "https://github.com/russel-gandhi/budget-constrained-knowledge-distillation",
        "mean": 0.2860, "std": 0.3530,
        "classes": test.classes,
        "labels": labels[pick].tolist(),
        "models": models,
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
