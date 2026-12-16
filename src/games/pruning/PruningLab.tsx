import { useEffect, useId, useMemo, useRef, useState } from "react";
import { classifyAll, neuronsAlive, parseModel, type Layer, type Manifest, type ManifestModel } from "./model";

const BASE = `${import.meta.env.BASE_URL}pruning/`;
const BUDGETS = [1, 0.2, 0.05, 0.02, 0.01];
const TOTAL = 266200;
const GALLERY = [0, 1, 20, 21, 40, 41, 60, 61, 80, 81, 100, 101, 120, 121, 140, 141, 160, 161, 180, 181];

type Method = "iht" | "prune";
const cache = new Map<string, Promise<Layer[]>>();
const loadModel = (name: string) => {
  if (!cache.has(name)) cache.set(name, fetch(`${BASE}${name}.bin`).then((r) => r.arrayBuffer()).then(parseModel));
  return cache.get(name)!;
};

const pct = (x: number, d = 2) => `${(100 * x).toFixed(d)}%`;

function Thumb({ pixels, label }: { pixels: Uint8Array; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(28, 28);
    for (let i = 0; i < 784; i++) {
      const v = 255 - pixels[i];
      img.data.set([v, v, v, 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  }, [pixels]);
  return <canvas ref={ref} width={28} height={28} className="lab-thumb" role="img" aria-label={label} />;
}

/** Slide from every weight down to 1% of them, and watch a real model keep (or lose) its accuracy. */
export default function PruningLab() {
  const sliderId = useId();
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [images, setImages] = useState<Uint8Array | null>(null);
  const [stop, setStop] = useState(4);
  const [method, setMethod] = useState<Method>("iht");
  const [result, setResult] = useState<{ name: string; predictions: number[]; correct: number; alive: number[]; kept: number } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([fetch(`${BASE}manifest.json`).then((r) => r.json()), fetch(`${BASE}images.bin`).then((r) => r.arrayBuffer())])
      .then(([m, img]) => {
        setManifest(m as Manifest);
        setImages(new Uint8Array(img));
      })
      .catch(() => setError(true));
  }, []);

  const budget = BUDGETS[stop];
  const model: ManifestModel | undefined = useMemo(() => {
    if (!manifest) return undefined;
    const name = budget === 1 ? "dense_kd" : `${method}_kd_${budget}`;
    return manifest.models.find((m) => m.name === name);
  }, [manifest, budget, method]);
  const other = manifest?.models.find((m) => m.name === `${method === "iht" ? "prune" : "iht"}_kd_${budget}`);

  useEffect(() => {
    if (!model || !manifest || !images) return;
    let live = true;
    loadModel(model.name)
      .then((layers) => {
        if (!live) return;
        const { predictions, correct } = classifyAll(layers, images, manifest);
        setResult({
          name: model.name,
          predictions,
          correct,
          alive: neuronsAlive(layers),
          kept: layers.reduce((n, L) => n + L.value.length, 0),
        });
      })
      .catch(() => setError(true));
    return () => {
      live = false;
    };
  }, [model, manifest, images]);

  if (error) return <p>The model files didn't load. Try reopening the lab.</p>;
  if (!manifest || !images || !model) return <p className="game-loading">Loading the models…</p>;

  const lit = Math.max(1, Math.round(budget * 400));
  const shown = result?.name === model.name ? result : null;

  return (
    <div className="lab">
      <div className="lab-controls">
        <label htmlFor={sliderId} className="lab-slider-label">
          Weights kept: <strong>{budget === 1 ? "all 100%" : pct(budget, 0)}</strong>
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={BUDGETS.length - 1}
          step={1}
          value={stop}
          onChange={(e) => setStop(Number(e.target.value))}
          aria-valuetext={`${pct(budget, 0)} of the weights`}
          className="lab-slider"
        />
        <div className="lab-ticks" aria-hidden="true">
          {BUDGETS.map((b) => (
            <span key={b}>{pct(b, 0)}</span>
          ))}
        </div>
        <fieldset className="lab-method" disabled={budget === 1}>
          <legend>How the network got small</legend>
          <label>
            <input type="radio" name="lab-method" checked={method === "iht"} onChange={() => setMethod("iht")} /> Trained under the
            budget (Russel's method)
          </label>
          <label>
            <input type="radio" name="lab-method" checked={method === "prune"} onChange={() => setMethod("prune")} /> Pruned once
            after training
          </label>
        </fieldset>
      </div>

      <div className="lab-readout" aria-live="polite">
        <div className="lab-big">
          <span className="lab-acc">{pct(model.testAcc)}</span>
          <span className="lab-acc-label">accuracy on all 10,000 test images</span>
        </div>
        <ul className="lab-facts">
          <li>
            <strong>{(shown?.kept ?? model.nnz).toLocaleString()}</strong> of {TOTAL.toLocaleString()} weights
          </li>
          {shown && (
            <li>
              <strong>
                {shown.correct}/{shown.predictions.length}
              </strong>{" "}
              right on the samples below, computed live in your browser
            </li>
          )}
          {shown && (
            <li>
              Neurons still connected: <strong>{shown.alive[0]}</strong>/300 and <strong>{shown.alive[1]}</strong>/100
            </li>
          )}
          {budget !== 1 && other && (
            <li className="lab-compare">
              {method === "iht" ? "Pruning once after training" : "Training under the budget"} gets{" "}
              <strong>{pct(other.testAcc)}</strong> at the same {pct(budget, 0)}.
            </li>
          )}
        </ul>
      </div>

      <div className="lab-grid" aria-hidden="true">
        {Array.from({ length: 400 }, (_, i) => (
          <span key={i} className={i < lit ? "is-on" : ""} />
        ))}
      </div>
      <p className="lab-grid-note">Each dot is 0.25% of the weights.</p>

      <ul className="lab-gallery" aria-label="Sample test images and the model's guesses">
        {GALLERY.map((i) => {
          const truth = manifest.classes[manifest.labels[i]];
          const guess = shown ? manifest.classes[shown.predictions[i]] : null;
          const right = guess === truth;
          return (
            <li key={i} className={guess ? (right ? "is-right" : "is-wrong") : ""}>
              <Thumb pixels={images.subarray(i * 784, (i + 1) * 784)} label={truth} />
              <span className="lab-guess">
                {guess ? (
                  <>
                    <span aria-hidden="true">{right ? "✓" : "✗"}</span> {guess}
                  </>
                ) : (
                  "…"
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="lab-note">
        {manifest.note}{" "}
        <a href={manifest.source} target="_blank" rel="noreferrer">
          Code ↗
        </a>
      </p>
    </div>
  );
}
