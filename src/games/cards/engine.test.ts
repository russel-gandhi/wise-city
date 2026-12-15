import { describe, expect, it } from "vitest";
import { makeRng } from "./core";
import { Hand, STARTING_STACK, type Move } from "./engine";

const call = (h: Hand): Move => ({ action: h.request().legal.includes("check") ? "check" : "call" });

describe("Discard Hold'em hand engine", () => {
  it("posts the blinds and lets the button act first preflop", () => {
    const h = new Hand(makeRng(1));
    expect(h.committed).toEqual([1, 2]);
    expect(h.actor).toBe(0);
    const r = h.request();
    expect(r.toCall).toBe(1);
    expect(r.legal).toEqual(["fold", "call", "raise"]);
    expect(r.minRaise).toBe(4);
    expect(r.maxRaise).toBe(STARTING_STACK);
  });

  it("gives the blinds away on a preflop fold", () => {
    const h = new Hand(makeRng(2));
    h.act({ action: "fold" });
    expect(h.phase).toBe("done");
    expect(h.result).toMatchObject({ kind: "fold", nets: [-1, 1], folder: 0 });
  });

  it("checks down through a discard to a showdown, with the big blind acting first after the flop", () => {
    const h = new Hand(makeRng(3));
    h.act(call(h)); // button completes
    h.act(call(h)); // big blind checks
    expect(h.street).toBe("flop");
    expect(h.actor).toBe(1);
    h.act(call(h));
    h.act(call(h));
    expect(h.phase).toBe("discard");
    h.discard(0, h.hole[0][0]);
    h.discard(1, h.hole[1][2]);
    expect(h.hole[0]).toHaveLength(2);
    expect(h.street).toBe("turn");
    for (let i = 0; i < 4; i++) h.act(call(h));
    expect(h.phase).toBe("done");
    expect(h.result!.kind).toBe("showdown");
    expect(Math.abs(h.result!.nets[0])).toBe(2);
  });

  it("caps a street at four bets or raises", () => {
    const h = new Hand(makeRng(4));
    for (let i = 0; i < 3; i++) h.act({ action: "raise", amount: h.request().minRaise! });
    expect(h.request().legal).not.toContain("raise");
  });

  it("stops betting once someone is all in, but still discards", () => {
    const h = new Hand(makeRng(5));
    h.act({ action: "raise", amount: 200 });
    h.act({ action: "call" });
    expect(h.phase).toBe("discard");
    h.discard(0, h.hole[0][1]);
    h.discard(1, h.hole[1][1]);
    expect(h.phase).toBe("done");
    expect(h.boardSeen).toHaveLength(5);
  });

  it("turns an illegal move into check, else fold", () => {
    const h = new Hand(makeRng(6));
    h.act({ action: "raise", amount: 3 }); // below the minimum
    expect(h.result).toMatchObject({ kind: "fold", folder: 0 });
  });

  it("never creates or loses chips over many random hands", () => {
    const rng = makeRng(7);
    for (let n = 0; n < 300; n++) {
      const h = new Hand(rng);
      while (h.phase !== "done") {
        if (h.phase === "discard") {
          h.discard(0, h.hole[0][Math.floor(rng() * 3)]);
          h.discard(1, h.hole[1][Math.floor(rng() * 3)]);
          continue;
        }
        const r = h.request();
        const roll = rng();
        if (roll < 0.1 && r.legal.includes("fold")) h.act({ action: "fold" });
        else if (roll < 0.35 && r.minRaise !== undefined) h.act({ action: "raise", amount: r.minRaise + Math.floor(rng() * (r.maxRaise! - r.minRaise + 1)) });
        else h.act(call(h));
      }
      expect(h.result!.nets[0] + h.result!.nets[1]).toBe(0);
      expect(h.stacks[0] + h.stacks[1] + h.pot).toBe(2 * STARTING_STACK);
    }
  });
});
