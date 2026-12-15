import { describe, expect, it } from "vitest";
import { INTAKE_KEYS, lineIn, sample, stateAfter } from "./replay";

describe("Kahiye call replay", () => {
  it("plays the lines in time order", () => {
    const times = sample.steps.map((s) => s.turn.t);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it("shows nothing before the call starts and everything at the end", () => {
    expect(stateAfter(0).turns).toHaveLength(0);
    const end = stateAfter(sample.steps.length);
    expect(end.done).toBe(true);
    expect(Object.keys(end.intake).sort()).toEqual([...INTAKE_KEYS].sort());
  });

  it("only ever cites lines that have already been said", () => {
    for (let n = 0; n <= sample.steps.length; n++) {
      const { turns, intake } = stateAfter(n);
      const said = new Set(turns.map((t) => t.id));
      for (const [key, v] of Object.entries(intake)) {
        for (const id of v.evidence) expect(said.has(id), `${key} cites ${id} before it's said (after ${n} lines)`).toBe(true);
      }
    }
  });

  it("cites only real lines in the doctor's summary", () => {
    const ids = new Set(sample.steps.map((s) => s.turn.id));
    for (const p of sample.summary.doctor_summary) for (const id of p.evidence) expect(ids.has(id)).toBe(true);
  });

  it("has every line readable in all three languages", () => {
    for (const s of sample.steps) {
      for (const lang of ["en", "hi", "bho"] as const) expect(lineIn(s.turn, lang).trim(), `${s.turn.id} in ${lang}`).not.toBe("");
    }
  });

  it("includes the patient speaking Bhojpuri and Kahiye stepping in", () => {
    expect(sample.steps.some((s) => s.turn.lang === "bho")).toBe(true);
    expect(sample.steps.some((s) => s.turn.speaker_id === "kahiye" && s.intervention)).toBe(true);
  });
});
