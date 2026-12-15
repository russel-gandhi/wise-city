// One hand of heads-up Discard Hold'em, with the official engine's rules (Poker_Bot_Synergy/Starter_Kit/engine.py):
// 200 chips, blinds 1 and 2, at most 4 bets or raises per street (the big blind counts preflop), a simultaneous
// exposed discard after the flop (also when all-in), and the best five of hole + board at showdown.
import { showdownScore, type Rng } from "./core";
import type { HistoryEntry, Street } from "./bot";

export const STARTING_STACK = 200;
const SB = 1;
const BB = 2;
const MAX_RAISES = 4;
const STREETS: Street[] = ["preflop", "flop", "turn", "river"];
const BOARD_SEEN: Record<Street, number> = { preflop: 0, flop: 3, turn: 4, river: 5 };

export type Seat = 0 | 1; // 0 = button (small blind), 1 = big blind
export type Move = { action: "fold" | "check" | "call" } | { action: "raise"; amount: number };

export interface Request {
  street: Street;
  legal: ("fold" | "check" | "call" | "raise")[];
  pot: number;
  myBet: number;
  oppBet: number;
  toCall: number;
  myStack: number;
  oppStack: number;
  minRaise?: number;
  maxRaise?: number;
}

export class Hand {
  hole: [number[], number[]];
  board: number[];
  stacks: [number, number] = [STARTING_STACK - SB, STARTING_STACK - BB];
  committed: [number, number] = [SB, BB];
  history: { street: Street; seat: Seat; action: Move["action"]; amount?: number }[] = [];
  discards: [number | null, number | null] = [null, null];
  streetIndex = 0;
  phase: "betting" | "discard" | "done" = "betting";
  result: { kind: "fold" | "showdown"; nets: [number, number]; folder?: Seat } | null = null;
  // betting-round state
  bets: [number, number] = [SB, BB];
  lastRaise = BB;
  raises = 1;
  actor: Seat = 0;
  acted: [boolean, boolean] = [false, false];

  constructor(rng: Rng) {
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.hole = [deck.slice(0, 3), deck.slice(3, 6)];
    this.board = deck.slice(6, 11); // fixed before any action, revealed street by street
    this.maybeSkipBetting();
  }

  get street(): Street {
    return STREETS[this.streetIndex];
  }
  get boardSeen(): number[] {
    return this.board.slice(0, this.phase === "done" && this.result?.kind === "showdown" ? 5 : BOARD_SEEN[this.street]);
  }
  get pot(): number {
    return this.committed[0] + this.committed[1];
  }

  request(): Request {
    const a = this.actor;
    const o = (1 - a) as Seat;
    const toCall = this.bets[o] - this.bets[a];
    const maxRaise = Math.min(this.bets[a] + this.stacks[a], this.bets[o] + this.stacks[o]);
    const legal: Request["legal"] = toCall > 0 ? ["fold", "call"] : ["check"];
    const canRaise = this.raises < MAX_RAISES && maxRaise > this.bets[o];
    const req: Request = {
      street: this.street,
      legal,
      pot: this.pot,
      myBet: this.bets[a],
      oppBet: this.bets[o],
      toCall,
      myStack: this.stacks[a],
      oppStack: this.stacks[o],
    };
    if (canRaise) {
      legal.push("raise");
      req.minRaise = Math.min(this.bets[o] + Math.max(this.lastRaise, 2), maxRaise);
      req.maxRaise = maxRaise;
    }
    return req;
  }

  historyFor(seat: Seat): HistoryEntry[] {
    return this.history.map((h) => ({
      street: h.street,
      actor: h.seat === seat ? "me" : "opp",
      action: h.action,
      ...(h.amount !== undefined ? { amount: h.amount } : {}),
    }));
  }

  /** Applies the current actor's move. Illegal moves become check, else fold, like the engine's corrections. */
  act(move: Move) {
    if (this.phase !== "betting") throw new Error("not a betting phase");
    const req = this.request();
    const a = this.actor;
    const o = (1 - a) as Seat;
    let m = move;
    const legalRaise = m.action === "raise" && req.minRaise !== undefined && m.amount >= req.minRaise && m.amount <= req.maxRaise!;
    if (!req.legal.includes(m.action) || (m.action === "raise" && !legalRaise)) m = { action: req.legal.includes("check") ? "check" : "fold" };

    if (m.action === "fold") {
      this.history.push({ street: this.street, seat: a, action: "fold" });
      return this.finish(a);
    }
    if (m.action === "check") this.history.push({ street: this.street, seat: a, action: "check" });
    else if (m.action === "call") {
      this.stacks[a] -= req.toCall;
      this.committed[a] += req.toCall;
      this.bets[a] = this.bets[o];
      this.history.push({ street: this.street, seat: a, action: "call", amount: this.bets[a] });
    } else {
      const amount = (m as Extract<Move, { action: "raise" }>).amount;
      const add = amount - this.bets[a];
      this.stacks[a] -= add;
      this.committed[a] += add;
      this.lastRaise = amount - this.bets[o];
      this.bets[a] = amount;
      this.raises += 1;
      this.acted[o] = false;
      this.history.push({ street: this.street, seat: a, action: "raise", amount });
    }
    this.acted[a] = true;
    if (this.acted[0] && this.acted[1] && this.bets[0] === this.bets[1]) return this.endStreet();
    this.actor = o;
  }

  /** Both players discard at once; the cards are shown to both. */
  discard(seat: Seat, card: number) {
    if (this.phase !== "discard") throw new Error("not a discard phase");
    if (!this.hole[seat].includes(card)) throw new Error("not your card");
    this.discards[seat] = card;
    if (this.discards[0] !== null && this.discards[1] !== null) {
      for (const s of [0, 1] as Seat[]) this.hole[s] = this.hole[s].filter((c) => c !== this.discards[s]);
      this.phase = "betting";
      this.nextStreet();
    }
  }

  private endStreet() {
    if (this.street === "flop") {
      this.phase = "discard";
      return;
    }
    this.nextStreet();
  }

  private nextStreet() {
    if (this.streetIndex === STREETS.length - 1) return this.finish(null);
    this.streetIndex++;
    this.bets = [0, 0];
    this.lastRaise = 0;
    this.raises = 0;
    this.actor = 1;
    this.acted = [false, false];
    this.maybeSkipBetting();
  }

  /** With someone all-in there is no more betting, but the discard still happens after the flop. */
  private maybeSkipBetting() {
    if (this.phase === "betting" && (this.stacks[0] === 0 || this.stacks[1] === 0)) this.endStreet();
  }

  private finish(folder: Seat | null) {
    this.phase = "done";
    if (folder !== null) {
      const lost = this.committed[folder];
      const nets: [number, number] = [0, 0];
      nets[folder] = -lost;
      nets[1 - folder] = lost;
      this.result = { kind: "fold", nets, folder };
      return;
    }
    const s0 = showdownScore(this.hole[0], this.board);
    const s1 = showdownScore(this.hole[1], this.board);
    const amt = this.committed[0];
    this.result = { kind: "showdown", nets: s0 > s1 ? [amt, -amt] : s1 > s0 ? [-amt, amt] : [0, 0] };
  }
}
