import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classifyAll, halfToFloat, neuronsAlive, parseModel, type Manifest } from "./model";

const dir = "public/pruning/";
const manifest = JSON.parse(readFileSync(dir + "manifest.json", "utf8")) as Manifest;
const images = new Uint8Array(readFileSync(dir + "images.bin"));
const load = (name: string) => {
  const b = readFileSync(dir + `${name}.bin`);
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};

describe("half-precision decoding", () => {
  it("decodes known values", () => {
    expect(halfToFloat(0x3c00)).toBe(1);
    expect(halfToFloat(0xc000)).toBe(-2);
    expect(halfToFloat(0x3555)).toBeCloseTo(0.33325, 4);
    expect(halfToFloat(0)).toBe(0);
  });
});

describe("the exported students, run in JavaScript", () => {
  it("ships 200 test images, 20 of each class", () => {
    expect(images.length).toBe(200 * 784);
    for (let c = 0; c < 10; c++) expect(manifest.labels.filter((l) => l === c)).toHaveLength(20);
  });

  // If the file parsing or the forward pass were wrong, accuracy would collapse to ~10% (chance).
  it.each(manifest.models.map((m) => [m.name, m] as const))("%s keeps its weight count and accuracy", (name, m) => {
    const layers = load(name);
    const kept = layers.reduce((n, L) => n + L.value.length, 0);
    expect(kept).toBeLessThanOrEqual(m.nnz);
    expect(kept).toBeGreaterThan(m.nnz * 0.99); // a few weights may round to zero in half precision
    const { correct, total } = classifyAll(layers, images, manifest);
    // 200 images is a small sample: allow ±8 points around the full 10,000-image accuracy.
    expect(Math.abs(correct / total - m.testAcc)).toBeLessThan(0.08);
  });

  it("shows the paper's result: gradual sparsity beats pruning once, at 1%", () => {
    const iht = manifest.models.find((m) => m.name === "iht_kd_0.01")!;
    const prune = manifest.models.find((m) => m.name === "prune_kd_0.01")!;
    expect(iht.testAcc).toBeGreaterThan(prune.testAcc);
    expect(neuronsAlive(load("iht_kd_0.01"))[0]).toBeLessThan(300);
  });
});
