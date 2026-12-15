// TypeScript port of pokerbot/agent.py: the features, the policy network (v4 champion weights), bet sizing,
// the discard choice and the opponent model of Russel's Discard Hold'em bot.
import model from "./model.json";
import preflop from "./preflop.json";
import { equity, isoKey, makeRng, PAIRS3, type Rng } from "./core";

export const N_FEAT = 30;
export const N_ACT = 6; // fold, check/call, raise 0.4 / 0.8 / 1.5 pot, all-in
const RAISE_FRAC = [0.4, 0.8, 1.5];
const STREETS = ["preflop", "flop", "turn", "river"] as const;
export type Street = (typeof STREETS)[number];

export interface Genome {
  W1: number[][];
  b1: number[];
  W2: number[][];
  Wl: number[][];
  b2: number[];
  dw: number[];
  temp: number[];
}
export const GENOME = (model as { genome: Genome }).genome;

export interface HistoryEntry {
  street: Street;
  actor: "me" | "opp";
  action: "fold" | "check" | "call" | "raise";
  amount?: number;
}

/** Python's round(): halves go to the nearest even number. */
export function roundHalfEven(v: number): number {
  const f = Math.floor(v);
  const d = v - f;
  if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(v);
}

export class OppModel {
  hands = 0;
  vpip = 0;
  acts = 0;
  raises = 0;
  faced = 0; // times the opponent responded to our bet or raise
  folds = 0;

  update(history: HistoryEntry[]) {
    this.hands += 1;
    let vp = false;
    let lastMeRaise = false;
    for (const e of history) {
      if (e.actor === "opp") {
        this.acts += 1;
        if (e.action === "raise") this.raises += 1;
        if (e.street === "preflop" && (e.action === "call" || e.action === "raise")) vp = true;
        if (lastMeRaise) {
          this.faced += 1;
          if (e.action === "fold") this.folds += 1;
        }
        lastMeRaise = false;
      } else {
        lastMeRaise = e.action === "raise";
      }
    }
    if (vp) this.vpip += 1;
  }

  feats(): [number, number, number] {
    return [(this.folds + 1) / (this.faced + 3), (this.raises + 1) / (this.acts + 4), (this.vpip + 2) / (this.hands + 3)];
  }
}

export interface FeatureInput {
  street: Street;
  board: number[];
  pot: number;
  toCall: number;
  myStack: number;
  history: HistoryEntry[];
  eq: [number, number, number];
  button: boolean;
  opp: OppModel;
  oppDiscard: number | null;
}

/** The 30 inputs to the policy network, as PolicyAgent.features. */
export function features(f: FeatureInput): number[] {
  const [eq, eq40, eq15] = f.eq;
  const pot = Math.max(f.pot, 1);
  const potOdds = f.toCall > 0 ? f.toCall / (pot + f.toCall) : 0;
  const spr = f.myStack / pot;
  let oppRSt = 0;
  let meRSt = 0;
  let oppRPrev = 0;
  let lastOppBet = 0;
  for (const e of f.history) {
    if (e.action !== "raise") continue;
    if (e.street === f.street) {
      if (e.actor === "opp") {
        oppRSt += 1;
        lastOppBet = e.amount ?? 0;
      } else meRSt += 1;
    } else if (e.actor === "opp") oppRPrev += 1;
  }
  const [fFold, fAggr, fVpip] = f.opp.feats();
  const suits = f.board.map((c) => c & 3);
  const ranks = f.board.map((c) => c >> 2);
  const flushy = f.board.length && Math.max(...[0, 1, 2, 3].map((s) => suits.filter((x) => x === s).length)) >= 3 ? 1 : 0;
  const paired = new Set(ranks).size < ranks.length ? 1 : 0;
  const od = f.oppDiscard !== null ? (f.oppDiscard >> 2) / 12 : 0;
  const si = STREETS.indexOf(f.street);
  const x = new Array<number>(N_FEAT).fill(0);
  x[0] = 1;
  x[1] = eq;
  x[2] = eq * eq;
  x[3] = potOdds;
  x[4] = eq - potOdds;
  x[5] = Math.min(f.toCall / pot, 3);
  x[6] = Math.log1p(spr) / 3;
  x[7] = f.button ? 1 : 0;
  x[8 + si] = 1;
  x[12] = oppRSt / 2;
  x[13] = meRSt / 2;
  x[14] = oppRPrev / 3;
  x[15] = Math.min(lastOppBet / pot, 3);
  x[16] = fFold;
  x[17] = fAggr;
  x[18] = fVpip;
  x[19] = od;
  x[20] = flushy;
  x[21] = paired;
  x[22] = (eq - 0.5) * (fAggr - 0.25) * 4;
  x[23] = (eq - 0.5) * x[5];
  x[24] = eq40;
  x[25] = eq15;
  x[26] = eq40 - potOdds;
  x[27] = eq15 - potOdds;
  x[28] = Math.min(f.pot / 400, 1);
  x[29] = (Math.min(oppRSt + oppRPrev, 4) / 4) * (eq15 - 0.5);
  return x;
}

/** Action probabilities, as policy_forward. `mask[a]` says whether action a is legal. */
export function policy(x: number[], mask: boolean[], g: Genome = GENOME): number[] {
  const H = g.b1.length;
  const h = new Array<number>(H);
  for (let j = 0; j < H; j++) {
    let s = g.b1[j];
    for (let i = 0; i < N_FEAT; i++) s += x[i] * g.W1[i][j];
    h[j] = Math.tanh(s);
  }
  const t = Math.max(g.temp[0], 0.05);
  const logits = new Array<number>(N_ACT);
  for (let a = 0; a < N_ACT; a++) {
    let s = g.b2[a];
    for (let j = 0; j < H; j++) s += h[j] * g.W2[j][a];
    for (let i = 0; i < N_FEAT; i++) s += x[i] * g.Wl[i][a];
    logits[a] = mask[a] ? s / t : -1e9;
  }
  const top = Math.max(...logits);
  const e = logits.map((l, a) => (mask[a] ? Math.exp(l - top) : 0));
  const sum = e.reduce((p, q) => p + q, 0);
  return e.map((v) => v / sum);
}

export interface ActionRequest {
  legal: ("fold" | "check" | "call" | "raise")[];
  pot: number;
  oppBet: number;
  toCall: number;
  minRaise?: number;
  maxRaise?: number;
}
export type Action = { action: "fold" | "check" | "call" } | { action: "raise"; amount: number };

/** Turns an abstract action index into a concrete move, as PolicyAgent.action_to_msg. */
export function toAction(a: number, req: ActionRequest): Action {
  if (a === 0) return { action: "fold" };
  if (a === 1 || !req.legal.includes("raise")) return { action: req.legal.includes("check") ? "check" : "call" };
  const amt = a === 5 ? req.maxRaise! : req.oppBet + roundHalfEven(RAISE_FRAC[a - 2] * (req.pot + req.toCall));
  return { action: "raise", amount: Math.max(req.minRaise!, Math.min(req.maxRaise!, amt)) };
}

/** Which of three hole cards to throw away, as PolicyAgent.discard; `keepEquity` scores each pair kept. */
export function chooseDiscard(hole: number[], keepEquity: (pair: [number, number], discard: number) => number, g: Genome = GENOME): number {
  let bestK = 0;
  let bestS = -1e9;
  PAIRS3.forEach(([i, j], k) => {
    const d = hole[3 - i - j];
    const pair: [number, number] = [hole[i], hole[j]];
    const eq = keepEquity(pair, d);
    const r1 = pair[0] >> 2;
    const r2 = pair[1] >> 2;
    const f = [r1 === r2 ? 1 : 0, (pair[0] & 3) === (pair[1] & 3) ? 1 : 0, [1, 2].includes(Math.abs(r1 - r2)) ? 1 : 0, Math.max(r1, r2) / 12, (d >> 2) / 12];
    const s = eq + f.reduce((acc, v, i2) => acc + v * g.dw[i2], 0) * 0.1;
    if (s > bestS) {
      bestK = k;
      bestS = s;
    }
  });
  const [i, j] = PAIRS3[bestK];
  return hole[3 - i - j];
}

const PRE = preflop as Record<string, number>;

/** Live Monte Carlo equities, cached per hand, as LiveOracle. */
export class Oracle {
  private cache = new Map<string, [number, number, number]>();
  constructor(
    private rng: Rng = makeRng(Date.now() & 0xffffffff),
    public n = 256,
  ) {}

  newHand() {
    this.cache.clear();
  }

  pre(h3: number[]): number {
    const v = PRE[isoKey(h3).join(",")];
    return v ?? equity(h3, [], [], 3, this.n, this.rng)[0];
  }

  private memo(key: string, f: () => [number, number, number]) {
    if (!this.cache.has(key)) this.cache.set(key, f());
    return this.cache.get(key)!;
  }

  flop3(h3: number[], board: number[]) {
    return this.memo(`f3:${[...h3].sort((a, b) => a - b)}`, () => equity(h3, board.slice(0, 3), [], 3, this.n, this.rng, true));
  }

  keep(pair: [number, number], board: number[], discard: number) {
    return this.memo(`k:${[...pair].sort((a, b) => a - b)}`, () => equity(pair, board.slice(0, 3), [discard], 3, this.n, this.rng))[0];
  }

  post(pair: number[], board: number[], discard: number) {
    return this.memo(`p:${[...pair].sort((a, b) => a - b)}:${board.length}`, () => equity(pair, board, [discard], 2, this.n, this.rng, true));
  }
}

/** As PolicyAgent.strength3: before the flop the single preflop equity stands in for all three. */
export function strength3(oracle: Oracle, street: Street, hole: number[], board: number[], discard: number | null): [number, number, number] {
  if (street === "preflop") {
    const v = oracle.pre(hole);
    return [v, v, v];
  }
  if (hole.length === 3) return oracle.flop3(hole, board);
  return oracle.post(hole, board, discard!);
}

/** Samples an action index from probabilities, as rng.choice(N_ACT, p=p). */
export function sample(p: number[], rng: Rng): number {
  let r = rng();
  for (let a = 0; a < p.length; a++) {
    r -= p[a];
    if (r < 0) return a;
  }
  for (let a = p.length - 1; a >= 0; a--) if (p[a] > 0) return a;
  return 1;
}
