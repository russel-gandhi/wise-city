import { lazy, Suspense } from "react";
import { Cards } from "../components/Cards";
import { hrefFor } from "../useMode";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";

// Lazy, so Recruiter mode never downloads the shader.
const Balatro = lazy(() => import("../components/reactbits/Balatro/Balatro"));

/** Stands in for the walkable arena until Phase 2 lands. Honest about it. */
export function ArenaPlaceholder() {
  const reduced = usePrefersReducedMotion();
  return (
    <main id="main" className="arena-placeholder">
      <div className="arena-bg" aria-hidden="true">
        <Suspense fallback={null}>
          <Balatro
            color1="#2f8a5f"
            color2="#d62839"
            color3="#0b2e21"
            contrast={3.5}
            lighting={0.4}
            swirl={0.3}
            speed={reduced ? 0 : 0.6}
            pixelSize={4}
            mouseStrength={0.8}
          />
        </Suspense>
      </div>
      <div className="arena-content">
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
      </div>
    </main>
  );
}
