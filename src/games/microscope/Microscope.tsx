import { useState, type KeyboardEvent } from "react";
import { excites, firesFor, INPUTS, NEURONS, shortName } from "./net";

type Pick = { kind: "neuron" | "project"; id: string };

const ROW = 26;
const TOP = 18;
const W = 640;
const H = TOP * 2 + ROW * (INPUTS.length - 1);
const IN_X = 220;
const N_X = 450;
const neuronY = (i: number) => TOP + ((H - TOP * 2) * (i + 0.5)) / NEURONS.length;
const inputY = (i: number) => TOP + i * ROW;

const pressable = (onPick: () => void) => ({
  role: "button",
  tabIndex: 0,
  onClick: onPick,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPick();
    }
  },
});

/** Click a neuron to see which projects make it fire, or a project to see which neurons it excites. */
export default function Microscope() {
  const [pick, setPick] = useState<Pick>({ kind: "neuron", id: "game-ai" });

  const strength = (projectId: string, neuronId: string) => {
    const n = NEURONS.find((x) => x.id === neuronId)!;
    const w = n.weights[projectId] ?? 0;
    if (pick.kind === "neuron") return pick.id === neuronId ? w : 0;
    return pick.id === projectId ? w : 0;
  };
  const projectLevel = (id: string) =>
    pick.kind === "project" ? (pick.id === id ? 1 : 0) : (NEURONS.find((n) => n.id === pick.id)!.weights[id] ?? 0);
  const neuronLevel = (id: string) =>
    pick.kind === "neuron" ? (pick.id === id ? 1 : 0) : (NEURONS.find((n) => n.id === id)!.weights[pick.id] ?? 0);

  const readout =
    pick.kind === "neuron"
      ? `${NEURONS.find((n) => n.id === pick.id)!.label} fires for ${firesFor(pick.id)
          .map((f) => `${f.project.name} (${f.weight.toFixed(1)})`)
          .join(", ")}.`
      : `${INPUTS.find((p) => p.id === pick.id)!.name} excites ${excites(pick.id)
          .map((e) => `${e.neuron.label} (${e.weight.toFixed(1)})`)
          .join(", ")}.`;

  return (
    <div className="micro">
      <p className="micro-note">
        A toy network, not a trained model: inputs are projects, hidden units are themes, and the weights are set by
        hand. Click a unit to see what drives it, the way interpretability work reads a real network.
      </p>
      <svg className="micro-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Toy network of projects and themes">
        {INPUTS.map((p, i) =>
          NEURONS.map((n, j) => {
            const w = n.weights[p.id];
            if (!w) return null;
            const s = strength(p.id, n.id);
            return (
              <line
                key={`${p.id}-${n.id}`}
                x1={IN_X}
                y1={inputY(i)}
                x2={N_X}
                y2={neuronY(j)}
                className={s ? "micro-edge is-live" : "micro-edge"}
                strokeWidth={s ? 1 + 4 * s : 1}
              />
            );
          }),
        )}
        {INPUTS.map((p, i) => {
          const level = projectLevel(p.id);
          return (
            <g
              key={p.id}
              className={`micro-node${level ? " is-live" : ""}`}
              aria-pressed={pick.kind === "project" && pick.id === p.id}
              aria-label={`Project ${p.name}`}
              {...pressable(() => setPick({ kind: "project", id: p.id }))}
            >
              <text x={IN_X - 12} y={inputY(i) + 4} textAnchor="end" className="micro-label">
                {shortName(p.id, p.name)}
              </text>
              <circle cx={IN_X} cy={inputY(i)} r={7} style={{ fillOpacity: 0.15 + 0.85 * level }} />
            </g>
          );
        })}
        {NEURONS.map((n, j) => {
          const level = neuronLevel(n.id);
          return (
            <g
              key={n.id}
              className={`micro-node micro-node--neuron${level ? " is-live" : ""}`}
              aria-pressed={pick.kind === "neuron" && pick.id === n.id}
              aria-label={`Neuron ${n.label}`}
              {...pressable(() => setPick({ kind: "neuron", id: n.id }))}
            >
              <circle cx={N_X} cy={neuronY(j)} r={14} style={{ fillOpacity: 0.15 + 0.85 * level }} />
              <text x={N_X + 22} y={neuronY(j) + 4} className="micro-label micro-label--neuron">
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="micro-readout" aria-live="polite">
        {readout}
      </p>
    </div>
  );
}
