import { useEffect } from "react";
import { useMode } from "./useMode";
import { ModeSwitch } from "./components/ModeSwitch";
import { RecruiterMode } from "./cv/RecruiterMode";
import { ArenaPlaceholder } from "./arena/ArenaPlaceholder";

export function App() {
  const mode = useMode();

  useEffect(() => {
    document.title =
      mode === "cv" ? "Russel Gandhi · CV" : "Seven Duce Arena · Russel Gandhi";
    window.scrollTo(0, 0);
  }, [mode]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <ModeSwitch mode={mode} />
      {mode === "cv" ? <RecruiterMode /> : <ArenaPlaceholder />}
    </>
  );
}
