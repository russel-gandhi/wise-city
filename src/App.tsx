import { lazy, Suspense, useEffect } from "react";
import { useRoute } from "./useMode";
import { ModeSwitch } from "./components/ModeSwitch";
import { RecruiterMode } from "./cv/RecruiterMode";
import { ArenaPlaceholder } from "./arena/ArenaPlaceholder";

// The game engine only loads for people who walk in.
const Town = lazy(() => import("./town/Town"));

export function App() {
  const { mode, room } = useRoute();

  useEffect(() => {
    document.title = mode === "cv" ? "Russel Gandhi · CV" : "Seven Duce Arena · Russel Gandhi";
    if (mode !== "town") window.scrollTo(0, 0);
  }, [mode]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <ModeSwitch mode={mode} />
      {mode === "cv" && <RecruiterMode />}
      {mode === "arena" && <ArenaPlaceholder />}
      {mode === "town" && (
        <Suspense fallback={<div className="town-loading">Opening the gates…</div>}>
          <Town room={room} />
        </Suspense>
      )}
    </>
  );
}
