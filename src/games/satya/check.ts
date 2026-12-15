// The Satya Desk: checks a claim about Russel against the sourced facts, the way SATYASUTRA checks claims
// against live sources. Deterministic rules, no model: it finds which fact the claim is about, pulls out
// what it asserts (a placing, a number, an amount), and compares. When nothing on record matches, it says
// "cannot tell" rather than guessing.
import { facts, type Source } from "../../data/facts";

export type Verdict = "supported" | "contradicted" | "cannot_tell";

export interface Result {
  verdict: Verdict;
  /** One line a person can read: what's true, with the real figure when it differs. */
  detail: string;
  sources: Source[];
}

interface Parsed {
  text: string;
  place?: number;
  top?: number;
  outOf?: number;
  denied: boolean;
  money?: number;
  percents: number[];
  rank?: number;
  pair?: [number, number];
}

const WORDS: Record<string, number> = { first: 1, second: 2, third: 3 };

function parse(raw: string): Parsed {
  const text = raw
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/(\d),(\d)/g, "$1$2");
  const p: Parsed = { text, denied: false, percents: [] };

  p.denied = /\b(didn't|did not|never|not)\s+(win|won)\b|\blost\b/.test(text);
  const top = /\btop\s*(\d+)\b/.exec(text);
  if (top) p.top = Number(top[1]);
  const ord = /\b(\d+)(?:st|nd|rd|th)\b(?!\s*%)/.exec(text);
  const word = /\b(first|second|third)\b/.exec(text);
  if (ord) p.place = Number(ord[1]);
  else if (word) p.place = WORDS[word[1]];
  else if (/\brunner[- ]?up\b/.test(text)) p.place = 2;
  else if (!p.denied && !p.top && /\b(won|win|wins|winner|winning|champion|champions)\b/.test(text)) p.place = 1;

  const outOf = /\b(?:out of|of)\s+(\d+)\s+(?:teams|entries|participants)\b/.exec(text);
  if (outOf) p.outOf = Number(outOf[1]);
  const money = /(?:₹|\brs\.?|\binr|\$|\busd)\s*(\d+(?:\.\d+)?)\s*(k\b|lakh)?/.exec(text);
  if (money) p.money = Number(money[1]) * (money[2] === "k" ? 1000 : money[2] === "lakh" ? 100000 : 1);
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*%/g)) p.percents.push(Number(m[1]));
  const rank = /\brank(?:ed)?\s*#?\s*(\d+)\b|#(\d+)\b/.exec(text);
  if (rank) p.rank = Number(rank[1] ?? rank[2]);
  const pair = /\b(\d+)\s+(?:out\s+)?of\s+(\d+)\b(?!\s+(?:teams|entries|participants))/.exec(text);
  if (pair) p.pair = [Number(pair[1]), Number(pair[2])];
  return p;
}

const winById = (id: string) => facts.wins.find((w) => w.id === id)!;
const roleById = (id: string) => facts.roles.find((r) => r.id === id)!;
const projectById = (id: string) => facts.projects.find((p) => p.id === id)!;
const honorById = (id: string) => facts.honors.find((h) => h.id === id)!;
const statById = (id: string) => facts.stats.find((s) => s.id === id)!;

const ok = (detail: string, sources: Source[]): Result => ({ verdict: "supported", detail, sources });
const no = (detail: string, sources: Source[]): Result => ({ verdict: "contradicted", detail, sources });

interface Entry {
  aliases: string[];
  check(p: Parsed): Result;
}

/** A placing: rank 1 (a win), a numbered place, or "top N". */
function placing(opts: { place?: number; top?: number; of?: number; truth: string; sources: Source[] }) {
  return (p: Parsed): Result => {
    const { truth, sources } = opts;
    if (p.denied) return opts.place === 1 ? no(`It did win: ${truth}.`, sources) : ok(truth, sources);
    if (p.outOf !== undefined && opts.of !== undefined && p.outOf !== opts.of) return no(`Actually ${truth}.`, sources);
    if (p.place !== undefined) {
      if (opts.place !== undefined) return p.place === opts.place ? ok(truth, sources) : no(`Actually ${truth}.`, sources);
      if (opts.top !== undefined) return no(`Actually ${truth}, not a win.`, sources);
    }
    if (p.top !== undefined) {
      const actualTop = opts.place ?? opts.top ?? Infinity;
      return p.top >= actualTop ? ok(truth, sources) : no(`Actually ${truth}.`, sources);
    }
    return ok(`On record: ${truth}.`, sources);
  };
}

const ENTRIES: Entry[] = [
  {
    aliases: ["ieee", "dataport", "urbanpulse", "urban pulse"],
    check: (p) => {
      const w = winById("ieee-dataport");
      if (p.money !== undefined) {
        return p.money === 40000
          ? ok("1st place at the IEEE DataPort Hackathon 2026, with a ₹40,000 prize.", w.sources)
          : no("The prize was ₹40,000 (1st place, IEEE DataPort Hackathon 2026).", w.sources);
      }
      return placing({ place: 1, truth: "1st place at the IEEE DataPort Hackathon 2026", sources: w.sources })(p);
    },
  },
  {
    aliases: ["buildathon", "ohio", "mech royale", "apexbastion", "apex bastion"],
    check: (p) => {
      const w = winById("buildathon");
      if (p.money !== undefined) return no("It came 2nd of 418; the $5,000 went to first place.", w.sources);
      return placing({ place: 2, of: 418, truth: "2nd of 418 teams in Mech Royale at the Builders Buildathon", sources: w.sources })(p);
    },
  },
  {
    aliases: ["novo nordisk", "novo", "gbs hackathon", "aegisx", "aegis"],
    check: (p) => placing({ place: 1, truth: "won the Novo Nordisk GBS Hackathon with AegisX AI", sources: winById("novo-nordisk").sources })(p),
  },
  {
    aliases: ["rvce", "rv college", "computer vision hackathon", "tamperguard", "traced"],
    check: (p) => placing({ top: 10, truth: "top 10 of 35 finalist teams at the India Computer Vision Hackathon 2026", sources: winById("cv-hackathon").sources })(p),
  },
  {
    aliases: ["carnegie mellon", "carnegie", "cmu"],
    check: () => {
      const r = roleById("cmu");
      return ok("Research intern at Carnegie Mellon since Sep 2026, on mechanistic interpretability of LLMs.", r.sources);
    },
  },
  {
    aliases: ["iiit bangalore", "iiitb", "iiit-b", "iiit"],
    check: () => {
      const e = facts.education.find((x) => x.id === "iiitb")!;
      return ok("B.Tech in AI and Data Science at IIIT Bangalore, 2025 to 2029.", e.sources);
    },
  },
  {
    aliases: ["aivancity", "paris", "summer school", "indo-french"],
    check: (p) => {
      const r = roleById("aivancity");
      const truth = "1 of 15 students selected from 59 applicants for the Indo-French summer school at aivancity, Paris";
      if (p.pair && !(p.pair[0] === 1 && (p.pair[1] === 15 || p.pair[1] === 59)) && !(p.pair[0] === 15 && p.pair[1] === 59)) {
        return no(`Actually ${truth}.`, r.sources);
      }
      return ok(truth + ".", r.sources);
    },
  },
  {
    aliases: ["ipm"],
    check: (p) => {
      const h = honorById("ipm");
      if (p.rank !== undefined && p.rank !== 7) return no("Rank 7 in India at the IPM Mega Final.", h.sources);
      return ok("Rank 7 in India at the IPM Mega Final (Oct 2021).", h.sources);
    },
  },
  {
    aliases: ["international mathematics olympiad", "maths olympiad", "math olympiad", "imo"],
    check: (p) => {
      const h = honorById("imo-school");
      if (p.rank === 1 && /\b(india|national|world|international rank)\b/.test(p.text)) {
        return no("School rank 1 in the International Mathematics Olympiad, not a national rank.", h.sources);
      }
      return ok("School rank 1 in the International Mathematics Olympiad (2022).", h.sources);
    },
  },
  {
    aliases: ["of its weights", "1% of", "one percent", "pruning", "fashion-mnist", "fashion mnist", "distillation"],
    check: (p) => {
      const s = statById("stat-kd");
      const claimed = p.percents.filter((x) => x !== 1);
      if (claimed.length && !claimed.some((x) => Math.abs(x - 87.69) < 0.6)) {
        return no("At 1% of the weights the student reached 87.69% test accuracy on Fashion-MNIST.", s.sources);
      }
      return ok("At 1% of the weights the student reached 87.69% test accuracy on Fashion-MNIST.", s.sources);
    },
  },
  {
    aliases: ["poker", "hold'em", "holdem"],
    check: () => ok("A Discard Hold'em bot evolved in a population battle royale; v4 beat v3 in 14 of 20 official-engine matches.", projectById("pokerbot").sources),
  },
  {
    aliases: ["kahiye", "bhojpuri"],
    check: () => ok("Kahiye joins teleconsultations so patients are heard in Bhojpuri, Hindi or English.", projectById("kahiye").sources),
  },
  {
    aliases: ["satyasutra"],
    check: () => ok("SATYASUTRA checks claims against live sources and says \"cannot tell\" instead of guessing.", projectById("satyasutra").sources),
  },
];

const CANNOT_TELL: Result = {
  verdict: "cannot_tell",
  detail: "Nothing on record matches this claim. That isn't proof it's false, only that nothing here backs it up.",
  sources: [],
};

const hasAlias = (text: string, alias: string) =>
  /^[a-z]/.test(alias) ? new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text) : text.includes(alias);

export function checkClaim(claim: string): Result {
  const p = parse(claim);
  if (!p.text.trim()) return CANNOT_TELL;
  const hits = ENTRIES.filter((e) => e.aliases.some((a) => hasAlias(p.text, a)));
  if (!hits.length) return CANNOT_TELL;
  const results = hits.map((e) => e.check(p));
  // One false part makes the whole claim false; otherwise it's supported, with every source shown.
  const bad = results.find((r) => r.verdict === "contradicted");
  if (bad) return bad;
  return {
    verdict: "supported",
    detail: results.map((r) => r.detail).join(" "),
    sources: results.flatMap((r) => r.sources).filter((s, i, all) => all.findIndex((x) => x.url === s.url) === i),
  };
}

export const EXAMPLE_CLAIMS = [
  "Russel won 1st place at the IEEE DataPort Hackathon",
  "Russel came first at the Ohio State Buildathon",
  "His network kept 1% of its weights at 95% accuracy",
  "Russel works at Google",
  "Russel was rank 7 in India at the IPM maths final",
];
