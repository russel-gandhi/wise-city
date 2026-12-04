import { useSyncExternalStore } from "react";

export type Mode = "arena" | "cv";

/** Hash routing keeps it static-host friendly: `#/cv` is Recruiter mode, anything else is the arena. */
export function modeFromHash(hash: string): Mode {
  return hash === "#/cv" ? "cv" : "arena";
}

export const hrefFor: Record<Mode, string> = { arena: "#/", cv: "#/cv" };

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useMode(): Mode {
  return useSyncExternalStore(
    subscribe,
    () => modeFromHash(window.location.hash),
    () => "arena",
  );
}
