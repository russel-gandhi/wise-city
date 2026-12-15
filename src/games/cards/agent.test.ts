import { describe, expect, it } from "vitest";
import { makeRng } from "./core";
import { BotPlayer } from "./agent";
import { Hand, type Seat } from "./engine";

describe("the ported bot at the table", () => {
  // A calling station never folds or raises. A working bot beats it; a broken port (wrong features, wrong
  // sizing, random play) would not. Fewer samples keeps the test quick; the site uses 256 like the original.
  it("only makes legal moves, and beats a calling station over 200 hands", () => {
    const bot = new BotPlayer(11, 96);
    const deal = makeRng(12);
    let net = 0;
    let illegal = 0;
    for (let n = 0; n < 200; n++) {
      const botSeat = (n % 2) as Seat;
      const h = new Hand(deal);
      bot.newHand();
      while (h.phase !== "done") {
        if (h.phase === "discard") {
          h.discard(botSeat, bot.discard(h, botSeat));
          const other = (1 - botSeat) as Seat;
          h.discard(other, h.hole[other][0]);
          continue;
        }
        if (h.actor === botSeat) {
          const req = h.request();
          const move = bot.act(h, botSeat);
          const ok =
            req.legal.includes(move.action) &&
            (move.action !== "raise" || (move.amount >= req.minRaise! && move.amount <= req.maxRaise!));
          if (!ok) illegal++;
          h.act(move);
        } else {
          h.act({ action: h.request().legal.includes("check") ? "check" : "call" });
        }
      }
      bot.endHand(h, botSeat);
      net += h.result!.nets[botSeat];
    }
    expect(illegal).toBe(0);
    expect(net).toBeGreaterThan(0);
  }, 60_000);
});
