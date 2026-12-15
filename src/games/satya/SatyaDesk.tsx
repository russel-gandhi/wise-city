import { useId, useState, type FormEvent } from "react";
import { checkClaim, EXAMPLE_CLAIMS, type Result, type Verdict } from "./check";

const LABEL: Record<Verdict, { text: string; mark: string }> = {
  supported: { text: "Supported", mark: "✓" },
  contradicted: { text: "Contradicted", mark: "✗" },
  cannot_tell: { text: "Cannot tell", mark: "?" },
};

/** Type a claim about Russel; the desk checks it against the sourced facts and shows its working. */
export default function SatyaDesk() {
  const inputId = useId();
  const [claim, setClaim] = useState("");
  const [checked, setChecked] = useState<{ claim: string; result: Result } | null>(null);

  const run = (text: string) => {
    if (!text.trim()) return;
    setClaim(text);
    setChecked({ claim: text, result: checkClaim(text) });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(claim);
  };

  return (
    <div className="satya">
      <form className="satya-form" onSubmit={submit}>
        <label htmlFor={inputId} className="satya-label">
          A claim about Russel
        </label>
        <div className="satya-row">
          <input
            id={inputId}
            className="satya-input"
            value={claim}
            onChange={(e) => setClaim(e.target.value)}
            placeholder="e.g. Russel came first at the Buildathon"
            autoComplete="off"
            maxLength={200}
          />
          <button type="submit" className="town-btn">
            Check
          </button>
        </div>
      </form>

      <div className="satya-examples" aria-label="Example claims">
        {EXAMPLE_CLAIMS.map((c) => (
          <button key={c} type="button" className="satya-chip" onClick={() => run(c)}>
            {c}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {checked && (
          <div className={`satya-verdict satya-verdict--${checked.result.verdict}`}>
            <p className="satya-claim">“{checked.claim}”</p>
            <p className="satya-badge">
              <span aria-hidden="true">{LABEL[checked.result.verdict].mark}</span> {LABEL[checked.result.verdict].text}
            </p>
            <p>{checked.result.detail}</p>
            {checked.result.sources.length > 0 && (
              <p className="satya-sources">
                Checked against:{" "}
                {checked.result.sources.map((s, i) => (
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
        )}
      </div>
    </div>
  );
}
