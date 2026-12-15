import { lazy, Suspense } from "react";
import { Cards } from "../components/Cards";
import { hrefFor } from "../useMode";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";

// Lazy, so Recruiter mode never downloads the shader.
const Balatro = lazy(() => import("../components/reactbits/Balatro/Balatro"));

/** The landing screen in front of the town. */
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
        <p className="arena-status">Arrow keys or WASD to walk · tap on a phone</p>
        <div className="arena-actions">
          <a className="arena-cta" href={hrefFor.town}>
            Enter the arena
          </a>
          <a className="arena-cta arena-cta--quiet" href={hrefFor.cv}>
            Just the CV
          </a>
        </div>
      </div>
    </main>
  );
}
