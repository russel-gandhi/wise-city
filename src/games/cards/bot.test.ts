import { describe, expect, it } from "vitest";
import fixtures from "./fixtures.json";
import { cardToInt } from "./core";
import { chooseDiscard, features, OppModel, policy, roundHalfEven, toAction, type HistoryEntry, type Street } from "./bot";

// Every expected value here comes from tools/cards/fixtures.py running Russel's original agent.py.

describe("policy parity with agent.py", () => {
  it("gives the same action probabilities on 200 random inputs", () => {
    for (const f of fixtures.policy) {
      const p = policy(f.x, f.mask.map(Boolean));
      f.p.forEach((v, a) => expect(p[a]).toBeCloseTo(v, 9));
    }
  });

  it("builds the same 30 features for 150 situations", () => {
    for (const f of fixtures.features) {
      const opp = Object.assign(new OppModel(), f.opp);
      const x = features({
        street: f.req.street as Street,
        board: f.req.board.map(cardToInt),
        pot: f.req.pot,
        toCall: f.req.to_call,
        myStack: f.req.my_stack,
        history: f.req.history as HistoryEntry[],
        // as strength3: preflop uses one equity for all three
        eq: (f.req.street === "preflop" ? [f.eq[0], f.eq[0], f.eq[0]] : f.eq) as [number, number, number],
        button: f.button,
        opp,
        oppDiscard: f.oppDiscard,
      });
      f.x.forEach((v, i) => expect(x[i], `feature ${i}`).toBeCloseTo(v, 12));
    }
  });

  it("sizes every action the same way, including Python's round-half-to-even", () => {
    expect(roundHalfEven(2.5)).toBe(2);
    expect(roundHalfEven(3.5)).toBe(4);
    for (const s of fixtures.sizing) {
      const req = {
        legal: s.req.legal_actions as ("fold" | "call" | "raise")[],
        pot: s.req.pot,
        oppBet: s.req.opp_bet,
        toCall: s.req.to_call,
        minRaise: s.req.min_raise,
        maxRaise: s.req.max_raise,
      };
      s.out.forEach((o, a) => expect(toAction(a, req)).toEqual(o.action === "raise" ? { action: "raise", amount: o.amount } : { action: o.action }));
    }
  });

  it("throws away the same card in 150 discard decisions", () => {
    for (const d of fixtures.discards) {
      const card = chooseDiscard(d.hole, (pair) => {
        const k = [[0, 1], [0, 2], [1, 2]].findIndex(([i, j]) => new Set([d.hole[i], d.hole[j]]).size === 2 && [d.hole[i], d.hole[j]].every((c) => pair.includes(c)));
        return d.keeps[k];
      });
      expect(card).toBe(cardToInt(d.discard));
    }
  });
});
