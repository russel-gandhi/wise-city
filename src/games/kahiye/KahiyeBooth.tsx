import { useEffect, useRef, useState } from "react";
import { INTAKE_KEYS, intakeLabel, LANG_NAME, lineIn, sample, stateAfter, type Lang } from "./replay";

const SPEED = 2; // the scripted call is about a minute; play it in about 30 seconds
const ROLE: Record<string, string> = {
  health_worker: "Health worker",
  patient: "Patient",
  doctor: "Doctor",
  family: "Family",
  kahiye: "Kahiye",
};

/** Kahiye's own sample consultation, replayed: pick a language and watch the intake fill in, line by line. */
export default function KahiyeBooth() {
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [focus, setFocus] = useState<string | null>(null);
  const started = useRef(0);
  const listRef = useRef<HTMLOListElement>(null);
  const { turns, intake, done } = stateAfter(shown);

  // Each line appears at its scripted time.
  useEffect(() => {
    if (!playing || done) return;
    const next = sample.steps[shown].turn.t / SPEED;
    const wait = Math.max(0, next * 1000 - (performance.now() - started.current));
    const id = setTimeout(() => setShown((n) => n + 1), wait);
    return () => clearTimeout(id);
  }, [playing, shown, done]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [shown]);

  const play = () => {
    // Resume from the current line's time, so pausing doesn't skip ahead.
    const at = shown ? sample.steps[shown - 1].turn.t / SPEED : 0;
    started.current = performance.now() - at * 1000;
    setPlaying(true);
  };
  const restart = () => {
    setShown(0);
    setFocus(null);
    started.current = performance.now();
    setPlaying(true);
  };
  const step = () => {
    setPlaying(false);
    setShown((n) => Math.min(n + 1, sample.steps.length));
  };

  return (
    <div className="kahiye">
      <p className="kahiye-note">
        A replay of Kahiye's own scripted demo call: four people and three languages, with Kahiye listening in.
      </p>

      <div className="kahiye-controls">
        {done ? (
          <button type="button" className="town-btn" onClick={restart}>
            Replay call
          </button>
        ) : (
          <button type="button" className="town-btn" onClick={playing ? () => setPlaying(false) : play}>
            {playing ? "Pause" : shown ? "Resume" : "Start the call"}
          </button>
        )}
        <button type="button" className="town-btn" onClick={step} disabled={done}>
          Next line
        </button>
        <fieldset className="kahiye-lang">
          <legend>Read it in</legend>
          {(Object.keys(LANG_NAME) as Lang[]).map((l) => (
            <label key={l}>
              <input type="radio" name="kahiye-lang" checked={lang === l} onChange={() => setLang(l)} /> {LANG_NAME[l]}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="kahiye-grid">
        <ol className="kahiye-call" ref={listRef} aria-live="polite" aria-label="The call">
          {turns.length === 0 && <li className="kahiye-empty">The call hasn't started.</li>}
          {turns.map((t) => (
            <li
              key={t.id}
              id={`kahiye-${t.id}`}
              className={`kahiye-line kahiye-line--${t.role}${focus === t.id ? " is-focus" : ""}`}
            >
              <p className="kahiye-who">
                <span className="kahiye-id">{t.id}</span> {t.speaker_name} · {ROLE[t.role] ?? t.role}{" "}
                <span className="kahiye-said">spoke {LANG_NAME[t.lang]}</span>
              </p>
              <p className="kahiye-text" lang={lang === "en" ? "en" : lang === "hi" ? "hi" : "bho"}>
                {lineIn(t, lang)}
              </p>
              {t.lang !== lang && (
                <p className="kahiye-original" lang={t.lang}>
                  Original: {t.original}
                </p>
              )}
            </li>
          ))}
        </ol>

        <aside className="kahiye-intake" aria-label="Intake checklist">
          <h3>Intake checklist</h3>
          <ul>
            {INTAKE_KEYS.map((key) => {
              const v = intake[key];
              return (
                <li key={key} className={v ? "is-filled" : ""}>
                  <span className="kahiye-field">
                    <span aria-hidden="true">{v ? "✓" : "○"}</span> {intakeLabel(key)}
                  </span>
                  {v ? (
                    <>
                      <span className="kahiye-value">{v.value}</span>
                      <span className="kahiye-evidence">
                        from{" "}
                        {v.evidence.map((id) => (
                          <button key={id} type="button" className="kahiye-cite" onClick={() => setFocus(id)}>
                            {id}
                          </button>
                        ))}
                      </span>
                    </>
                  ) : (
                    <span className="kahiye-value kahiye-value--empty">not asked yet</span>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      {done && (
        <div className="kahiye-summary">
          <h3>After the call</h3>
          <p className="kahiye-sub">For the doctor, every point citing its line:</p>
          <ul>
            {sample.summary.doctor_summary.map((p) => (
              <li key={p.point}>
                {p.point}{" "}
                {p.evidence.map((id) => (
                  <button key={id} type="button" className="kahiye-cite" onClick={() => setFocus(id)}>
                    {id}
                  </button>
                ))}
              </li>
            ))}
          </ul>
          <p className="kahiye-sub">For the family, in Bhojpuri:</p>
          <p lang="bho" className="kahiye-family">
            {sample.summary.family_note.text}
          </p>
          <p className="kahiye-original">{sample.summary.family_note.english}</p>
        </div>
      )}

      <p className="kahiye-credit">
        Script:{" "}
        <a href="https://github.com/russel-gandhi/kahiye" target="_blank" rel="noreferrer">
          Kahiye's sample consultation ↗
        </a>
      </p>
    </div>
  );
}
