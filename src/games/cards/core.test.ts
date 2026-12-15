import { describe, expect, it } from "vitest";
import fixtures from "./fixtures.json";
import { equity, evaluate, isoKey, makeRng, showdownScore } from "./core";

// fixtures.json is produced by tools/cards/fixtures.py running Russel's original Python on the same inputs.

describe("hand evaluator parity with pokerbot/core.py", () => {
  it("scores 900 random 5-, 6- and 7-card hands exactly as the Python does", () => {
    for (const h of fixtures.hands) expect(evaluate(h.cards), h.cards.join(",")).toBe(h.score);
  });

  it("agrees with the official engine on 300 showdowns", () => {
    for (const s of fixtures.showdowns) {
      const a = showdownScore(s.a, s.board);
      const b = showdownScore(s.b, s.board);
      expect(Math.sign(a - b), `${s.a} vs ${s.b} on ${s.board}`).toBe(s.winner);
    }
  });
});

describe("preflop key parity", () => {
  it("canonicalises 200 hands exactly as iso_key does", () => {
    for (const f of fixtures.iso) expect(isoKey(f.cards)).toEqual(f.key);
  });
});

describe("Monte Carlo equity", () => {
  const rng = makeRng(1);
  it("is about right for hands with known equity", () => {
    // Aces against a random 2-card hand: about 85%. A 7-2 offsuit: about 35%.
    const aces = equity([48, 49], [], [], 2, 4000, rng)[0];
    expect(aces).toBeGreaterThan(0.82);
    expect(aces).toBeLessThan(0.88);
    const sevenDuce = equity([20, 1], [], [], 2, 4000, rng)[0];
    expect(sevenDuce).toBeGreaterThan(0.31);
    expect(sevenDuce).toBeLessThan(0.38);
  });

  it("rates a hand lower against strong ranges than against a random hand", () => {
    // Middle pair on a dry flop: fine against anything, worse against hands that would bet.
    const [all, top40, top15] = equity([28, 29], [44, 25, 2], [], 2, 3000, rng, true);
    expect(top40).toBeLessThan(all);
    expect(top15).toBeLessThan(top40 + 0.02);
  });
});
