import { describe, expect, it } from "vitest";
import { facts } from "../../data/facts";
import { excites, firesFor, INPUTS, NEURONS } from "./net";

describe("Microscope toy network", () => {
  it("only wires up projects that exist", () => {
    const ids = new Set(facts.projects.map((p) => p.id));
    for (const n of NEURONS) for (const id of Object.keys(n.weights)) expect(ids.has(id), `${n.id} -> ${id}`).toBe(true);
  });

  it("keeps weights in (0, 1] and gives every neuron at least two inputs", () => {
    for (const n of NEURONS) {
      expect(Object.keys(n.weights).length, n.id).toBeGreaterThanOrEqual(2);
      for (const w of Object.values(n.weights)) {
        expect(w).toBeGreaterThan(0);
        expect(w).toBeLessThanOrEqual(1);
      }
    }
  });

  it("lists a neuron's strongest inputs first, and every input excites something", () => {
    const fires = firesFor("game-ai");
    expect(fires[0].weight).toBeGreaterThanOrEqual(fires[fires.length - 1].weight);
    for (const p of INPUTS) expect(excites(p.id).length, p.id).toBeGreaterThan(0);
  });
});
