// A toy network for the Microscope: projects are the inputs, themes are the hidden "neurons", and the
// weights are set by hand from what each project actually does. It's a picture of how mechanistic
// interpretability reads a network (which inputs make a unit fire), not a trained model.
import { facts } from "../../data/facts";

export interface Neuron {
  id: string;
  label: string;
  /** Project id -> weight in (0, 1]. */
  weights: Record<string, number>;
}

export const NEURONS: Neuron[] = [
  {
    id: "scratch",
    label: "Builds from scratch",
    weights: { "nn-from-scratch": 1, roboforge: 1, kd: 0.7, "blast-radius": 0.6, pokerbot: 0.5 },
  },
  {
    id: "game-ai",
    label: "Game AI",
    weights: { apexbastion: 1, pokerbot: 1, roboforge: 0.8 },
  },
  {
    id: "india",
    label: "India-first",
    weights: { kahiye: 1, satyasutra: 1, nivaran: 0.9, aml: 0.7, ipo: 0.6 },
  },
  {
    id: "evidence",
    label: "Shows its evidence",
    weights: { satyasutra: 1, aegisx: 1, kahiye: 0.8, aml: 0.7, rematch: 0.6, ipo: 0.5 },
  },
  {
    id: "agents",
    label: "Agents",
    weights: { aegisx: 1, rematch: 1, satyasutra: 0.7, nivaran: 0.6, kahiye: 0.5 },
  },
  {
    id: "inside",
    label: "Looks inside models",
    weights: { kd: 1, "nn-from-scratch": 0.9, urbanpulse: 0.7, "text-classification": 0.6 },
  },
];

/** Shorter names where the full project name won't fit beside the diagram. */
const SHORT: Record<string, string> = {
  kd: "Network at 1% weights",
  "text-classification": "Sparse vs dense text",
  "nn-from-scratch": "NumPy neural network",
  aml: "AML detector",
};
export const shortName = (id: string, name: string) => SHORT[id] ?? name;

/** The projects that feed at least one neuron, in facts.json order. */
export const INPUTS = facts.projects.filter((p) => NEURONS.some((n) => p.id in n.weights));

/** How strongly a neuron fires for each project, strongest first. */
export function firesFor(neuronId: string) {
  const n = NEURONS.find((x) => x.id === neuronId);
  if (!n) return [];
  return Object.entries(n.weights)
    .map(([projectId, w]) => ({ project: INPUTS.find((p) => p.id === projectId)!, weight: w }))
    .sort((a, b) => b.weight - a.weight);
}

/** Which neurons a project excites, strongest first. */
export function excites(projectId: string) {
  return NEURONS.filter((n) => projectId in n.weights)
    .map((n) => ({ neuron: n, weight: n.weights[projectId] }))
    .sort((a, b) => b.weight - a.weight);
}
