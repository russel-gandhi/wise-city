import { Cards } from "../components/Cards";
import { hrefFor } from "../useMode";

/** Stands in for the walkable arena until Phase 2 lands. Honest about it. */
export function ArenaPlaceholder() {
  return (
    <main id="main" className="arena-placeholder">
      <Cards size={96} />
      <h1 className="arena-title">
        Seven Duce
        <br />
        Arena
      </h1>
      <p className="arena-sub">
        A portfolio you walk around. Every building is a playable version of something Russel built.
      </p>
      <p className="arena-status">Under construction. The doors open soon.</p>
      <a className="arena-cta" href={hrefFor.cv}>
        Read the CV meanwhile
      </a>
    </main>
  );
}
