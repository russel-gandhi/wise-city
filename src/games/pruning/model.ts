// Runs the Pruning Lab's students in the browser: the 784-300-100-10 MLP from Russel's KD repo, retrained with
// its own code and exported by tools/pruning/export.py. Sparse layers multiply only the kept weights.

export const SIZES = [784, 300, 100, 10] as const;

export interface Layer {
  inputs: number;
  outputs: number;
  bias: Float32Array;
  /** Kept weights as (row-major index, value) pairs. Dense layers store every weight this way too. */
  index: Uint32Array;
  value: Float32Array;
}

export interface ManifestModel {
  name: string;
  method: "dense" | "iht" | "prune";
  budget: number;
  nnz: number;
  testAcc: number;
  bytes: number;
}

export interface Manifest {
  note: string;
  source: string;
  mean: number;
  std: number;
  classes: string[];
  labels: number[];
  models: ManifestModel[];
}

/** IEEE 754 half precision to a JS number (no Float16Array needed). */
export function halfToFloat(h: number): number {
  const sign = h & 0x8000 ? -1 : 1;
  const exp = (h >> 10) & 0x1f;
  const frac = h & 0x3ff;
  if (exp === 0) return sign * 2 ** -14 * (frac / 1024);
  if (exp === 31) return frac ? NaN : sign * Infinity;
  return sign * 2 ** (exp - 15) * (1 + frac / 1024);
}

/**
 * File layout, per layer: u8 format (0 dense, 1 sparse), f32 bias[out], then
 * dense: f16 W[out*in] | sparse: u32 nnz, u32 idx[nnz], f16 val[nnz]. Little-endian, unaligned.
 */
export function parseModel(buf: ArrayBuffer): Layer[] {
  const view = new DataView(buf);
  let at = 0;
  const layers: Layer[] = [];
  for (let l = 0; l < SIZES.length - 1; l++) {
    const inputs = SIZES[l];
    const outputs = SIZES[l + 1];
    const sparse = view.getUint8(at) === 1;
    at += 1;
    const bias = new Float32Array(outputs);
    for (let i = 0; i < outputs; i++, at += 4) bias[i] = view.getFloat32(at, true);
    const nnz = sparse ? view.getUint32(at, true) : inputs * outputs;
    if (sparse) at += 4;
    const index = new Uint32Array(nnz);
    if (sparse) for (let i = 0; i < nnz; i++, at += 4) index[i] = view.getUint32(at, true);
    else for (let i = 0; i < nnz; i++) index[i] = i;
    const value = new Float32Array(nnz);
    for (let i = 0; i < nnz; i++, at += 2) value[i] = halfToFloat(view.getUint16(at, true));
    // Dense files store zeros too; drop them so "kept weights" counts what's really there.
    if (!sparse) {
      const keep = [...value.keys()].filter((i) => value[i] !== 0);
      layers.push({ inputs, outputs, bias, index: Uint32Array.from(keep, (i) => index[i]), value: Float32Array.from(keep, (i) => value[i]) });
    } else {
      layers.push({ inputs, outputs, bias, index, value });
    }
  }
  if (at !== buf.byteLength) throw new Error(`model file has ${buf.byteLength - at} unexpected trailing bytes`);
  return layers;
}

/** Logits for one image (already normalised). */
export function forward(layers: Layer[], x: Float32Array): Float32Array {
  let a = x;
  layers.forEach((L, li) => {
    const out = Float32Array.from(L.bias);
    for (let k = 0; k < L.index.length; k++) {
      const idx = L.index[k];
      const row = (idx / L.inputs) | 0;
      out[row] += L.value[k] * a[idx - row * L.inputs];
    }
    if (li < layers.length - 1) for (let i = 0; i < out.length; i++) if (out[i] < 0) out[i] = 0;
    a = out;
  });
  return a;
}

export const argmax = (v: Float32Array) => v.reduce((best, x, i, arr) => (x > arr[best] ? i : best), 0);

export function normalise(pixels: Uint8Array, mean: number, std: number): Float32Array {
  const x = new Float32Array(pixels.length);
  for (let i = 0; i < pixels.length; i++) x[i] = (pixels[i] / 255 - mean) / std;
  return x;
}

/** Predictions for every sample image, and how many were right. */
export function classifyAll(layers: Layer[], images: Uint8Array, m: Manifest) {
  const n = m.labels.length;
  const predictions: number[] = [];
  let correct = 0;
  for (let i = 0; i < n; i++) {
    const p = argmax(forward(layers, normalise(images.subarray(i * 784, (i + 1) * 784), m.mean, m.std)));
    predictions.push(p);
    if (p === m.labels[i]) correct++;
  }
  return { predictions, correct, total: n };
}

/** Hidden neurons with at least one kept incoming weight, per hidden layer. */
export function neuronsAlive(layers: Layer[]): number[] {
  return layers.slice(0, -1).map((L) => new Set(Array.from(L.index, (idx) => (idx / L.inputs) | 0)).size);
}
