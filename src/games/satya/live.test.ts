import { describe, expect, it } from "vitest";
import { applyTrace, checkLive, Offline, parseSse, Refused, type Step } from "./live";

// The shape SATYASUTRA's /agent/stream sends: format_sse() per trace event, then one `result` event (verdict_body).
const trace = (seq: number, kind: string, node: string, extra = "") =>
  `id: ${seq}\nevent: ${kind}\ndata: {"seq":${seq},"job":"j","kind":"${kind}","node":"${node}","at":"2026-12-16T00:00:00Z"${extra}}\n\n`;
const RESULT = {
  post: { id: "p", url: "", source_id: "api_text" },
  extraction: { status: "ok", reason: "", model: "gemini", non_claims: 0, promoted: 0, non_claim_items: [] },
  claims: [
    {
      claim_id: "c1",
      text: "Nana Patekar is dead",
      quote: "nana patekar dead",
      lang: "en",
      label: "REFUTED",
      confidence_band: "high",
      flags: [],
      reasons: ["trusted fact-check rates the same claim false"],
      explanation: {},
      citations: [
        { role: "contradicts", route: "factcheck", source_id: "fc", url: "https://example.org/fc", fetched_at: "2026-12-16T00:00:00Z", tier: 2, passage: "x", passage_sha256: "y", publisher: "BOOM", rating: "False", reviewed_claim: "Nana Patekar passed away" },
      ],
      related: [],
      ledger_seq: 7,
      entities: [{ name: "Nana Patekar", id: "Q1", label: "Nana Patekar", description: "Indian actor", url: "https://www.wikidata.org/wiki/Q1", died: null, died_references: null }],
    },
  ],
  record_id: "r",
};
const STREAM =
  trace(1, "node_started", "read_post", ',"data":{"inputs":["text"]}') +
  trace(2, "node_finished", "read_post", ',"elapsed_ms":3,"data":{"outputs":["post"]}') +
  trace(3, "node_started", "registry") +
  trace(4, "tool_call", "registry", ',"data":{"name":"factcheck.search","summary":"3 reviews"}') +
  trace(5, "node_finished", "registry", ',"elapsed_ms":420') +
  trace(6, "run_finished", "") +
  `event: result\ndata: ${JSON.stringify(RESULT)}\n\n`;

/** A fetch that answers with `body` cut into small chunks, the way a real stream arrives. */
function fakeFetch(body: string, init: { status?: number; type?: string } = {}): typeof fetch {
  return (async () => {
    const bytes = new TextEncoder().encode(body);
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < bytes.length; i += 37) c.enqueue(bytes.slice(i, i + 37));
        c.close();
      },
    });
    return new Response(stream, { status: init.status ?? 200, headers: { "content-type": init.type ?? "text/event-stream; charset=utf-8" } });
  }) as typeof fetch;
}

describe("parseSse", () => {
  it("returns whole events and keeps the unfinished tail", () => {
    const { events, rest } = parseSse("event: a\ndata: 1\n\nevent: b\ndata: 2\n\nevent: c\nda");
    expect(events).toEqual([
      { event: "a", data: "1" },
      { event: "b", data: "2" },
    ]);
    expect(rest).toBe("event: c\nda");
  });

  it("accepts CRLF line endings", () => {
    expect(parseSse("event: a\r\ndata: 1\r\n\r\n").events).toEqual([{ event: "a", data: "1" }]);
  });
});

describe("applyTrace", () => {
  it("opens a step, records its tools, then marks it done with its time", () => {
    let steps: Step[] = [];
    for (const ev of parseSse(STREAM).events.filter((e) => e.event !== "result")) steps = applyTrace(steps, ev);
    expect(steps).toEqual([
      { node: "read_post", done: true, ms: 3, tools: [] },
      { node: "registry", done: true, ms: 420, tools: ["factcheck.search"] },
    ]);
  });
});

describe("checkLive", () => {
  it("streams the steps and returns the server's verdicts", async () => {
    const seen: Step[][] = [];
    const out = await checkLive("nana patekar dead", { base: "http://x", fetchImpl: fakeFetch(STREAM), onStep: (s) => seen.push(s) });
    expect(out.claims[0].label).toBe("REFUTED");
    expect(out.claims[0].citations[0].publisher).toBe("BOOM");
    expect(seen.length).toBeGreaterThan(2);
    expect(seen.at(-1)!.every((s) => s.done)).toBe(true);
  });

  it("sends the claim to /agent/stream, encoded", async () => {
    let asked = "";
    const spy = (async (url: string) => {
      asked = url;
      return (fakeFetch(STREAM) as () => Promise<Response>)();
    }) as unknown as typeof fetch;
    await checkLive("a & b", { base: "https://api.example/", fetchImpl: spy });
    expect(asked).toBe("https://api.example/agent/stream?text=a%20%26%20b");
  });

  it("calls a network failure offline", async () => {
    const down = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    await expect(checkLive("x", { fetchImpl: down })).rejects.toBeInstanceOf(Offline);
  });

  it("calls the tunnel's 404 page offline", async () => {
    await expect(checkLive("x", { fetchImpl: fakeFetch("<html>ngrok</html>", { status: 404, type: "text/html" }) })).rejects.toBeInstanceOf(Offline);
  });

  it("passes on the server's refusal for a private topic", async () => {
    const refuse = (async () =>
      new Response(JSON.stringify({ detail: "This looks like a private matter." }), { status: 409, headers: { "content-type": "application/json" } })) as typeof fetch;
    await expect(checkLive("x", { fetchImpl: refuse })).rejects.toThrow(new Refused("This looks like a private matter."));
  });

  it("reports a failed step instead of hanging", async () => {
    const failed = trace(1, "node_started", "extract") + trace(2, "error", "extract", ',"data":{"type":"SourceError"}');
    await expect(checkLive("x", { fetchImpl: fakeFetch(failed) })).rejects.toBeInstanceOf(Refused);
  });
});
