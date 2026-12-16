import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { checkClaim, EXAMPLE_CLAIMS, type Result, type Verdict } from "./check";
import { checkLive, Refused, SAY, STEP_NAMES, SURE, type LiveClaim, type LiveResult, type Step } from "./live";

const LABEL: Record<Verdict, { text: string; mark: string }> = {
  supported: { text: "Supported", mark: "✓" },
  contradicted: { text: "Contradicted", mark: "✗" },
  cannot_tell: { text: "Cannot tell", mark: "?" },
};

const TONE_MARK = { ok: "✓", bad: "✗", warn: "!", idle: "?" } as const;

/** Examples that only the live server can answer. */
const LIVE_EXAMPLES = ["RBI is withdrawing ₹500 notes from circulation", "Nana Patekar is dead"];

type State =
  | { kind: "idle" }
  | { kind: "local"; claim: string; result: Result; offline?: boolean }
  | { kind: "checking"; claim: string; steps: Step[] }
  | { kind: "live"; claim: string; result: LiveResult; steps: Step[] }
  | { kind: "refused"; claim: string; why: string };

/**
 * Type any claim. Claims about Russel are checked here against his sourced facts. Anything else goes to the real
 * SATYASUTRA server, step by step; when that server is offline the desk says so and gives the offline answer.
 */
export default function SatyaDesk() {
  const inputId = useId();
  const [claim, setClaim] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(), []);

  const run = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setClaim(raw);
    running.current?.abort();
    const local = checkClaim(text);
    if (local.verdict !== "cannot_tell") {
      setState({ kind: "local", claim: text, result: local });
      return;
    }
    const ctrl = new AbortController();
    running.current = ctrl;
    setState({ kind: "checking", claim: text, steps: [] });
    let steps: Step[] = [];
    try {
      const result = await checkLive(text, {
        signal: ctrl.signal,
        onStep: (s) => {
          steps = s;
          if (!ctrl.signal.aborted) setState({ kind: "checking", claim: text, steps: s });
        },
      });
      if (!ctrl.signal.aborted) setState({ kind: "live", claim: text, result, steps });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      if (err instanceof Refused) setState({ kind: "refused", claim: text, why: err.message });
      else setState({ kind: "local", claim: text, result: local, offline: true }); // Offline, or anything unexpected
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(claim);
  };

  return (
    <div className="satya">
      <form className="satya-form" onSubmit={submit}>
        <label htmlFor={inputId} className="satya-label">
          A claim to check
        </label>
        <div className="satya-row">
          <input
            id={inputId}
            className="satya-input"
            value={claim}
            onChange={(e) => setClaim(e.target.value)}
            placeholder="e.g. Nana Patekar is dead, or Russel came first at the Buildathon"
            autoComplete="off"
            maxLength={300}
          />
          <button type="submit" className="town-btn" disabled={state.kind === "checking"}>
            {state.kind === "checking" ? "Checking…" : "Check"}
          </button>
        </div>
      </form>

      <div className="satya-examples" aria-label="Example claims">
        {[...EXAMPLE_CLAIMS, ...LIVE_EXAMPLES].map((c) => (
          <button key={c} type="button" className="satya-chip" onClick={() => void run(c)}>
            {c}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {state.kind === "local" && <LocalVerdict claim={state.claim} result={state.result} offline={state.offline} />}
        {state.kind === "checking" && (
          <div className="satya-verdict satya-verdict--cannot_tell">
            <p className="satya-claim">“{state.claim}”</p>
            <p className="satya-badge">Asking SATYASUTRA…</p>
            <Steps steps={state.steps} live />
          </div>
        )}
        {state.kind === "live" && <LiveVerdict claim={state.claim} result={state.result} steps={state.steps} />}
        {state.kind === "refused" && (
          <div className="satya-verdict satya-verdict--cannot_tell">
            <p className="satya-claim">“{state.claim}”</p>
            <p className="satya-badge">Not checked</p>
            <p>{state.why}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function LocalVerdict({ claim, result, offline }: { claim: string; result: Result; offline?: boolean }) {
  return (
    <div className={`satya-verdict satya-verdict--${result.verdict}`}>
      <p className="satya-claim">“{claim}”</p>
      {offline && (
        <p className="satya-offline">
          SATYASUTRA's live server is offline right now (it runs on Russel's machine), so this is the offline desk, which
          only knows facts about Russel.
        </p>
      )}
      <p className="satya-badge">
        <span aria-hidden="true">{LABEL[result.verdict].mark}</span> {LABEL[result.verdict].text}
      </p>
      <p>{result.detail}</p>
      {result.sources.length > 0 && (
        <p className="satya-sources">
          Checked against:{" "}
          {result.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && " · "}
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.label} ↗
              </a>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function Steps({ steps, live }: { steps: Step[]; live?: boolean }) {
  if (!steps.length) return live ? <p className="satya-steps-wait">Connecting to the live server…</p> : null;
  return (
    <ol className="satya-steps">
      {steps.map((s) => (
        <li key={s.node} className={s.done ? "is-done" : "is-running"}>
          <span aria-hidden="true">{s.done ? "✓" : "…"}</span> {STEP_NAMES[s.node] ?? s.node}
          {s.done && s.ms !== undefined && <span className="satya-ms"> {(s.ms / 1000).toFixed(1)}s</span>}
        </li>
      ))}
    </ol>
  );
}

function LiveVerdict({ claim, result, steps }: { claim: string; result: LiveResult; steps: Step[] }) {
  return (
    <div className="satya-live">
      {result.claims.length === 0 ? (
        <div className="satya-verdict satya-verdict--cannot_tell">
          <p className="satya-claim">“{claim}”</p>
          <p className="satya-badge">? {SAY.NOT_A_CLAIM.headline}</p>
          {result.extraction.reason && <p>{result.extraction.reason}</p>}
        </div>
      ) : (
        result.claims.map((c, i) => <LiveClaimCard key={i} c={c} />)
      )}
      <details className="satya-how">
        <summary>How the live server decided</summary>
        <Steps steps={steps} />
      </details>
      <p className="satya-live-note">Checked live by SATYASUTRA's real pipeline: models read, rules decide.</p>
    </div>
  );
}

const TONE_CLASS = { ok: "supported", bad: "contradicted", warn: "warn", idle: "cannot_tell" } as const;

function LiveClaimCard({ c }: { c: LiveClaim }) {
  const say = SAY[c.label] ?? { headline: c.label, tone: "idle" as const, advice: "" };
  const web = c.citations.filter((e) => e.route === "web");
  const reviews = c.citations.filter((e) => e.route !== "web");
  const deaths = (c.entities ?? []).filter((e) => e.died);
  return (
    <div className={`satya-verdict satya-verdict--${TONE_CLASS[say.tone]}`}>
      <p className="satya-claim">“{c.text}”</p>
      <p className="satya-badge">
        <span aria-hidden="true">{TONE_MARK[say.tone]}</span> {say.headline}
      </p>
      {SURE[c.confidence_band] && <p className="satya-sure">{SURE[c.confidence_band]}</p>}
      {say.advice && <p>{say.advice}</p>}
      <p className="satya-found">What it found</p>
      <ul className="satya-sources">
        {web.map((e) => (
          <li key={e.url}>
            <a href={e.url} target="_blank" rel="noreferrer">
              {e.publisher || "A news outlet"} ↗
            </a>
            {e.role === "supports" ? " reports it as fact." : " says it is false."}
          </li>
        ))}
        {reviews.map((e) => (
          <li key={e.url}>
            <a href={e.url} target="_blank" rel="noreferrer">
              {e.publisher || "A fact-checker"} ↗
            </a>{" "}
            rated it {e.rating ? `“${e.rating}”` : "(see the link)"}.
          </li>
        ))}
        {c.citations.length === 0 && <li>No fact-checker it searches has covered this claim.</li>}
        {deaths.map((e) => (
          <li key={e.url}>
            Wikidata lists a date of death for {e.label}: {e.died}. It is volunteer-edited, so this is a hint, not a check.
          </li>
        ))}
      </ul>
    </div>
  );
}
