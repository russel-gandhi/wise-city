// Seats Russel's bot at the table: reads the hand, asks the oracle for equity, builds the features, samples an
// action from the policy and sizes it, exactly as PolicyAgent.act / PolicyAgent.discard do.
import { makeRng, type Rng } from "./core";
import { chooseDiscard, features, N_ACT, OppModel, Oracle, policy, sample, strength3, toAction } from "./bot";
import type { Hand, Move, Seat } from "./engine";

export class BotPlayer {
  readonly opp = new OppModel();
  readonly oracle: Oracle;
  private rng: Rng;

  constructor(seed = Date.now() & 0xffffffff, samples = 256) {
    this.rng = makeRng(seed);
    this.oracle = new Oracle(makeRng(seed ^ 0x9e3779b9), samples);
  }

  newHand() {
    this.oracle.newHand();
  }

  act(hand: Hand, seat: Seat): Move {
    const req = hand.request();
    const hole = hand.hole[seat];
    const board = hand.boardSeen;
    const bothDiscarded = hand.discards[0] !== null && hand.discards[1] !== null && hand.hole[seat].length === 2;
    const eq = strength3(this.oracle, req.street, hole, board, bothDiscarded ? hand.discards[seat] : null);
    const x = features({
      street: req.street,
      board,
      pot: req.pot,
      toCall: req.toCall,
      myStack: req.myStack,
      history: hand.historyFor(seat),
      eq,
      button: seat === 0,
      opp: this.opp,
      oppDiscard: bothDiscarded ? hand.discards[1 - seat] : null,
    });
    const mask = new Array<boolean>(N_ACT).fill(req.legal.includes("raise"));
    mask[0] = req.legal.includes("fold");
    mask[1] = req.legal.includes("check") || req.legal.includes("call");
    const a = sample(policy(x, mask), this.rng);
    return toAction(a, { legal: req.legal, pot: req.pot, oppBet: req.oppBet, toCall: req.toCall, minRaise: req.minRaise, maxRaise: req.maxRaise });
  }

  discard(hand: Hand, seat: Seat): number {
    const board = hand.boardSeen;
    return chooseDiscard(hand.hole[seat], (pair, d) => this.oracle.keep(pair, board, d));
  }

  /** Learn from the hand just played, as the real bot does between hands. */
  endHand(hand: Hand, seat: Seat) {
    this.opp.update(hand.historyFor(seat));
  }
}
