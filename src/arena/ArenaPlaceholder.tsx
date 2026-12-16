import { Suspense } from "react";
import "@fontsource/mr-dafoe/latin-400.css";
import { Cards } from "../components/Cards";
import { lazyOptional } from "../lazyOptional";
import { hrefFor } from "../useMode";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";

// Lazy, so Recruiter mode never downloads the shader; optional, so a failed download leaves a plain background.
const Balatro = lazyOptional(() => import("../components/reactbits/Balatro/Balatro"));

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
          <span className="arena-title-wise">Wise</span>{" "}
          <span className="arena-title-city">City</span>
        </h1>
        <p className="arena-tagline">Like Vice City, but the crimes are against overfitting.</p>
        <p className="arena-sub">
          A portfolio you walk around. Every building is a playable version of something Russel built.
        </p>
        <p className="arena-status">Arrow keys or WASD to walk · tap on a phone</p>
        <div className="arena-actions">
          <a className="arena-cta" href={hrefFor.town}>
            Enter Wise City
          </a>
          <a className="arena-cta arena-cta--quiet" href={hrefFor.cv}>
            Recruiter mode
          </a>
        </div>
      </div>
    </main>
  );
}
