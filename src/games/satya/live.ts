// The Satya Desk's live mode: sends a claim to Russel's real SATYASUTRA server (GET /agent/stream) and reads its
// Server-Sent Events as they arrive: one event per pipeline step, then a `result` event with the verdicts. The server
// only runs while Russel has it and its tunnel up, so every failure to reach it is reported as "offline" and the
// booth falls back to the offline checker.

/** The public front door (a Vercel proxy to the tunnel). Override with VITE_SATYA_API, e.g. http://localhost:8000. */
export const SATYA_API: string = (import.meta.env.VITE_SATYA_API as string | undefined) ?? "https://vercel-bice-six-85.vercel.app";

export type Label = "SUPPORTED" | "REFUTED" | "MISSING_CONTEXT" | "UNVERIFIABLE_YET" | "NOT_A_CLAIM";

export interface Citation {
  url: string;
  route: string;
  role: string;
  tier: number;
  publisher?: string;
  rating?: string;
  reviewed_claim?: string;
  reviewed_at?: string | null;
}

export interface Entity {
  label: string;
  description?: string;
  url: string;
  died?: string | null;
  died_references?: number | null;
}

export interface LiveClaim {
  text: string;
  quote?: string;
  label: Label;
  confidence_band: "high" | "medium" | "low" | string;
  reasons: string[];
  citations: Citation[];
  entities?: Entity[];
  ledger_seq?: number;
}

export interface LiveResult {
  extraction: { status: string; reason?: string };
  claims: LiveClaim[];
}

export interface Step {
  node: string;
  done: boolean;
  ms?: number;
  tools: string[];
}

/** What a person reads for each verdict: the same words SATYASUTRA's own page uses. */
export const SAY: Record<Label, { headline: string; tone: "ok" | "bad" | "warn" | "idle"; advice: string }> = {
  REFUTED: { headline: "This is false.", tone: "bad", advice: "Do not forward it. Share the correction instead." },
  SUPPORTED: { headline: "This checks out.", tone: "ok", advice: "A trusted fact-check agrees with it." },
  MISSING_CONTEXT: { headline: "This is misleading.", tone: "warn", advice: "Part of it may be true, but important context is missing." },
  UNVERIFIABLE_YET: { headline: "We can't confirm this yet.", tone: "idle", advice: "Do not forward it until a source you trust confirms it." },
  NOT_A_CLAIM: { headline: "There is nothing here to check.", tone: "idle", advice: "" },
};

export const SURE: Record<string, string> = {
  high: "Confident.",
  medium: "Fairly sure.",
  low: "Little to go on, so treat this as a first look.",
};

/** The agent's graph nodes, in plain words. */
export const STEP_NAMES: Record<string, string> = {
  read_post: "Reading the claim",
  extract: "Pulling out what it claims",
  registry: "Searching published fact-checks",
  official: "Comparing with RBI and SEBI releases",
  web: "Searching live news",
  ground: "Looking up names on Wikidata",
  judge: "Checking the fact-checks are about this claim",
  decide: "Applying the rules",
};

export class Offline extends Error {
  constructor(why: string) {
    super(why);
    this.name = "Offline";
  }
}

/** The server answered but would not check this text (a private topic, blank text, a failed step). */
export class Refused extends Error {
  constructor(why: string) {
    super(why);
    this.name = "Refused";
  }
}

export interface SseEvent {
  event: string;
  data: string;
}

/** Splits a growing SSE buffer into whole events; returns them and the unfinished tail. */
export function parseSse(buffer: string): { events: SseEvent[]; rest: string } {
  const text = buffer.replace(/\r\n/g, "\n");
  const blocks = text.split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: SseEvent[] = [];
  for (const block of blocks) {
    let event = "message";
    const data: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    }
    if (data.length) events.push({ event, data: data.join("\n") });
  }
  return { events, rest };
}

/** Folds one trace event into the list of steps shown to the visitor. */
export function applyTrace(steps: Step[], ev: SseEvent): Step[] {
  const e = JSON.parse(ev.data) as { node?: string; elapsed_ms?: number; data?: { name?: string } };
  if (!e.node) return steps;
  const i = steps.findIndex((s) => s.node === e.node);
  const at = i >= 0 ? steps[i] : { node: e.node, done: false, tools: [] };
  let next: Step = at;
  if (ev.event === "node_finished") next = { ...at, done: true, ms: e.elapsed_ms };
  else if (ev.event === "tool_call" && e.data?.name) next = { ...at, tools: [...at.tools, e.data.name] };
  return i >= 0 ? steps.map((s, j) => (j === i ? next : s)) : [...steps, next];
}

interface Options {
  base?: string;
  signal?: AbortSignal;
  onStep?: (steps: Step[]) => void;
  /** Gives up if the server has not answered at all in this long. */
  connectMs?: number;
  fetchImpl?: typeof fetch;
}

/** Runs the real claim agent on `text`. Throws Offline when the server can't be reached, Refused when it won't check it. */
export async function checkLive(text: string, opts: Options = {}): Promise<LiveResult> {
  const { base = SATYA_API, signal, onStep, connectMs = 12000, fetchImpl = fetch } = opts;
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  signal?.addEventListener("abort", stop);
  const timer = setTimeout(stop, connectMs);
  let res: Response;
  try {
    res = await fetchImpl(`${base.replace(/\/$/, "")}/agent/stream?text=${encodeURIComponent(text)}`, {
      signal: ctrl.signal,
      headers: { Accept: "text/event-stream" },
    });
  } catch {
    signal?.removeEventListener("abort", stop);
    throw signal?.aborted ? new DOMException("aborted", "AbortError") : new Offline("could not reach the server");
  } finally {
    clearTimeout(timer);
  }
  try {
    const kind = res.headers.get("content-type") ?? "";
    if (res.status === 409 || res.status === 422) {
      const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
      throw new Refused(typeof body.detail === "string" ? body.detail : "The server would not check this text.");
    }
    if (!res.ok || !kind.includes("text/event-stream") || !res.body) throw new Offline(`server answered ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let steps: Step[] = [];
    for (;;) {
      const { value, done } = await reader.read();
      if (value) buffer += decoder.decode(value, { stream: true });
      const parsed = parseSse(done ? buffer + "\n\n" : buffer);
      buffer = parsed.rest;
      for (const ev of parsed.events) {
        if (ev.event === "result") return JSON.parse(ev.data) as LiveResult;
        if (ev.event === "error") throw new Refused("One step of the check failed on the server. Try again in a minute.");
        const updated = applyTrace(steps, ev);
        if (updated !== steps) {
          steps = updated;
          onStep?.(steps);
        }
      }
      if (done) throw new Refused("The server finished without a verdict.");
    }
  } finally {
    signal?.removeEventListener("abort", stop);
  }
}
