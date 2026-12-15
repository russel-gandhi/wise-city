// TypeScript port of pokerbot/core.py from Russel's Poker_Bot_Synergy: the hand evaluator (same score encoding,
// so scores match the Python exactly), Monte Carlo equity, and the preflop suit-isomorphism key.
// Cards are ints 0..51: card = rank * 4 + suit, rank 0..12 (2..A), suit 0..3 (s h d c).

export const RANKS = "23456789TJQKA";
export const SUITS = "shdc";

export const cardToInt = (c: string) => RANKS.indexOf(c[0]) * 4 + SUITS.indexOf(c[1]);
export const intToCard = (i: number) => RANKS[i >> 2] + SUITS[i & 3];

const hb = (m: number) => (m > 0 ? 31 - Math.clz32(m) : -1);

function topK(mask: number, k: number): number {
  let v = 0;
  let n = 0;
  for (let r = 12; r >= 0 && n < k; r--) {
    if ((mask >> r) & 1) {
      v = v * 16 + r;
      n++;
    }
  }
  return v * 16 ** (k - n);
}

function straightHigh(mask: number): number {
  const m2 = (mask << 1) | ((mask >> 12) & 1); // bit 0 = ace-low
  const s = m2 & (m2 >> 1) & (m2 >> 2) & (m2 >> 3) & (m2 >> 4);
  return s > 0 ? hb(s & 0x3fff) + 3 : -1;
}

const clear = (mask: number, rank: number) => (rank >= 0 ? mask & ~(1 << rank) : mask);
const C = 1 << 20;

/** Score of 5 to 7 distinct cards; higher wins. Identical to core.py's `_evaluate`. */
export function evaluate(cards: number[]): number {
  const counts = new Array<number>(13).fill(0);
  const suitCount = [0, 0, 0, 0];
  const suitMask = [0, 0, 0, 0];
  for (const c of cards) {
    counts[c >> 2]++;
    suitCount[c & 3]++;
    suitMask[c & 3] |= 1 << (c >> 2);
  }
  let rmask = 0;
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  let npairs = 0;
  for (let r = 0; r < 13; r++) {
    if (counts[r] > 0) rmask |= 1 << r;
    if (counts[r] >= 2) {
      m2 |= 1 << r;
      npairs++;
    }
    if (counts[r] >= 3) m3 |= 1 << r;
    if (counts[r] >= 4) m4 |= 1 << r;
  }
  // numpy argmax: the first suit with the highest count
  let fs = 0;
  for (let s = 1; s < 4; s++) if (suitCount[s] > suitCount[fs]) fs = s;
  const hasFlush = suitCount[fs] >= 5;
  const fmask = suitMask[fs];
  const sfHigh = hasFlush ? straightHigh(fmask) : -1;
  const stHigh = straightHigh(rmask);

  const q = hb(m4);
  const t = hb(m3);
  const pHi = hb(m2);
  const fhPair = hb(clear(m2, t));
  const p2 = hb(clear(m2, pHi));

  // Later categories override earlier ones, in the same order as the Python.
  let score = topK(rmask, 5);
  if (npairs >= 1) score = 1 * C + Math.max(pHi, 0) * 4096 + topK(clear(rmask, pHi), 3);
  if (npairs >= 2) score = 2 * C + Math.max(pHi, 0) * 256 + Math.max(p2, 0) * 16 + topK(clear(clear(rmask, pHi), p2), 1);
  if (t >= 0) score = 3 * C + t * 256 + topK(clear(rmask, t), 2);
  if (stHigh >= 0) score = 4 * C + stHigh;
  if (hasFlush) score = 5 * C + topK(fmask, 5);
  if (t >= 0 && fhPair >= 0) score = 6 * C + t * 16 + fhPair;
  if (q >= 0) score = 7 * C + q * 16 + topK(clear(rmask, q), 1);
  if (sfHigh >= 0) score = 8 * C + sfHigh;
  return score;
}

export const PAIRS3: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 2],
];

/** Best score using two of the hole cards when holding three (the bot's rule before the discard). */
export function best(hole: number[], board: number[]): number {
  if (hole.length === 2) return evaluate([...hole, ...board]);
  let out = -1;
  for (const [a, b] of PAIRS3) out = Math.max(out, evaluate([hole[a], hole[b], ...board]));
  return out;
}

/** The official engine's showdown: best five of hole + board, using any number of hole cards. */
export const showdownScore = (hole: number[], board: number[]) => evaluate([...hole, ...board]);

export type Rng = () => number;

/** mulberry32: small, fast, seedable. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STRONG_Q = [0.6, 0.85];

/**
 * Equity (win + tie/2) of `my` against a random opponent holding `oppN` cards, with the board completed at
 * random; with `strong`, also against only the opponent holdings whose made hand on the current board is in
 * the top 40% / top 15%. Same estimator as core.py's equity / equity2 (its random draws differ, of course).
 */
export function equity(my: number[], board: number[], dead: number[], oppN: number, n: number, rng: Rng, strong = false): [number, number, number] {
  const used = new Set([...my, ...board, ...dead]);
  const avail: number[] = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) avail.push(c);
  const need = oppN + 5 - board.length;
  const wins = new Float64Array(n);
  const now = new Float64Array(n);
  const deck = avail.slice();
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < need; k++) {
      const j = k + Math.floor(rng() * (deck.length - k));
      [deck[k], deck[j]] = [deck[j], deck[k]];
    }
    const opp = deck.slice(0, oppN);
    const full = [...board, ...deck.slice(oppN, need)];
    const a = best(my, full);
    const b = best(opp, full);
    wins[i] = a > b ? 1 : a === b ? 0.5 : 0;
    if (strong && board.length >= 3) now[i] = best(opp, board);
  }
  const mean = wins.reduce((s, w) => s + w, 0) / n;
  if (!strong || board.length < 3) return [mean, mean, mean];
  const sorted = Array.from(now).sort((x, y) => x - y);
  const ranged = STRONG_Q.map((q) => {
    const thr = sorted[Math.min(n - 1, Math.floor(q * n))];
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      if (now[i] >= thr) {
        num += wins[i];
        den++;
      }
    }
    return num / Math.max(den, 1);
  });
  return [mean, ranged[0], ranged[1]];
}

const SUIT_PERMS: number[][] = (() => {
  const out: number[][] = [];
  const go = (rest: number[], acc: number[]) => {
    if (!rest.length) out.push(acc);
    rest.forEach((x, i) => go([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, x]));
  };
  go([0, 1, 2, 3], []);
  return out;
})();

/** Canonical suit-isomorphism key for a 3-card preflop hand, as core.py's iso_key. */
export function isoKey(cards3: number[]): number[] {
  let bestKey: number[] | null = null;
  for (const p of SUIT_PERMS) {
    const k = cards3.map((c) => (c >> 2) * 4 + p[c & 3]).sort((x, y) => x - y);
    if (!bestKey || k[0] < bestKey[0] || (k[0] === bestKey[0] && (k[1] < bestKey[1] || (k[1] === bestKey[1] && k[2] < bestKey[2])))) {
      bestKey = k;
    }
  }
  return bestKey!;
}
