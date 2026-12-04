import { facts, projectById, type Project } from "../data/facts";
import { Cards } from "../components/Cards";
import { Sources } from "../components/Sources";
import { formatMonth, formatRange } from "./dates";
import { FlapResult, GoldSpark, StatNumber, TiltCard } from "./effects";

const linkLabels: Record<keyof Project["links"], string> = {
  demo: "Live demo",
  video: "Demo video",
  writeup: "Write-up",
  repo: "Code",
};

function ProjectLinks({ project }: { project: Project }) {
  const entries = (Object.keys(linkLabels) as (keyof Project["links"])[])
    .map((k) => [k, project.links[k]] as const)
    .filter(([, url]) => url);
  if (entries.length === 0) return null;
  return (
    <span className="project-links">
      {entries.map(([k, url]) => (
        <a key={k} href={url} target="_blank" rel="noreferrer">
          {linkLabels[k]} ↗
        </a>
      ))}
    </span>
  );
}

export function RecruiterMode() {
  const { person, stats, roles, wins, projects, writing, education, honors } = facts;
  const featured = projects.filter((p) => p.featured);
  const more = projects.filter((p) => !p.featured);

  return (
    <main id="main" className="cv">
      <header className="cv-hero">
        <Cards size={64} />
        <h1>{person.name}</h1>
        <p className="cv-tagline">{person.tagline}</p>
        <p className="cv-summary">{person.summary}</p>
        <nav aria-label="Profiles" className="cv-links">
          {person.links.map((l) => (
            <a key={l.url} href={l.url} target={l.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer">
              {l.label}
            </a>
          ))}
        </nav>
        <p className="cv-meta">
          {person.location} · {person.pronouns}
        </p>
      </header>

      <section aria-labelledby="numbers">
        <h2 id="numbers" className="sr-only">By the numbers</h2>
        <ul className="stats">
          {stats.map((s) => (
            <li key={s.id} className="stat">
              <StatNumber stat={s} />
              <p className="stat-label">{s.label}</p>
              <Sources sources={s.sources} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="now">
        <h2 id="now" className="label">Now</h2>
        <ul className="roles">
          {roles.map((r) => (
            <li key={r.id} className="role">
              <div className="role-head">
                <h3>
                  {r.title}, <span className="org">{r.org}</span>
                </h3>
                <span className="when">{formatRange(r.start, r.end)}</span>
              </div>
              <p>{r.summary}</p>
              <Sources sources={r.sources} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="wins">
        <h2 id="wins" className="label">Wins</h2>
        <ul className="wins">
          {wins.map((w) => {
            const card = (
              <div className="win">
                <div className="win-result">
                  <FlapResult text={w.result} />
                </div>
                <h3 className="win-event">{w.event}</h3>
                <p className="win-detail">
                  {projectById(w.project)?.name} · {w.detail}
                </p>
                {w.team.length > 0 && <p className="win-team">With {w.team.join(", ")}</p>}
                <Sources sources={w.sources} />
              </div>
            );
            return <li key={w.id}>{w.result.startsWith("1st") ? <GoldSpark>{card}</GoldSpark> : card}</li>;
          })}
        </ul>
      </section>

      <section aria-labelledby="projects">
        <h2 id="projects" className="label">Selected projects</h2>
        <ul className="projects">
          {featured.map((p) => (
            <li key={p.id} className="project-slot">
              <TiltCard>
                <div className="project">
                  <h3>{p.name}</h3>
                  <p>{p.oneLiner}</p>
                  <ul className="tags" aria-label="Topics">
                    {p.tags.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  <ProjectLinks project={p} />
                  <Sources sources={p.sources} />
                </div>
              </TiltCard>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="more">
        <h2 id="more" className="label">More builds</h2>
        <ul className="more">
          {more.map((p) => (
            <li key={p.id}>
              <h3>{p.name}</h3>
              <p>{p.oneLiner}</p>
              <ProjectLinks project={p} />
              <Sources sources={p.sources} />
            </li>
          ))}
        </ul>
      </section>

      <div className="two-col">
        <section aria-labelledby="writing">
          <h2 id="writing" className="label">Writing</h2>
          <ul className="plain">
            {writing.map((w) => (
              <li key={w.id}>
                <a href={w.url} target="_blank" rel="noreferrer">
                  {w.title} ↗
                </a>
                <span className="when"> {formatMonth(w.date.slice(0, 7))}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="education">
          <h2 id="education" className="label">Education</h2>
          <ul className="plain">
            {education.map((e) => (
              <li key={e.id}>
                <strong>{e.school}</strong>, {e.degree}{" "}
                <span className="when">
                  {e.start}–{e.end}
                </span>{" "}
                <Sources sources={e.sources} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="honors">
        <h2 id="honors" className="label">Before all this: maths</h2>
        <ul className="plain honors">
          {honors.map((h) => (
            <li key={h.id}>
              <strong>{h.title}</strong> · {h.issuer} <span className="when">{formatMonth(h.date)}</span>{" "}
              <Sources sources={h.sources} />
            </li>
          ))}
        </ul>
      </section>

      <footer className="cv-footer">
        <p>Every claim on this page links to where you can check it.</p>
      </footer>
    </main>
  );
}
