import { useSyncExternalStore } from "react";

export type Mode = "arena" | "town" | "cv";

export interface Route {
  mode: Mode;
  /** `#/town/<room>` opens a building directly. */
  room?: string;
}

/** Hash routing keeps it static-host friendly. `#/cv` is Recruiter mode, `#/town` the town, anything else the landing. */
export function parseHash(hash: string): Route {
  if (hash === "#/cv") return { mode: "cv" };
  const town = /^#\/town(?:\/([a-z-]+))?$/.exec(hash);
  if (town) return town[1] ? { mode: "town", room: town[1] } : { mode: "town" };
  return { mode: "arena" };
}

export function modeFromHash(hash: string): Mode {
  return parseHash(hash).mode;
}

export const hrefFor: Record<Mode, string> = { arena: "#/", town: "#/town", cv: "#/cv" };

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useHash(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
}

export function useRoute(): Route {
  return parseHash(useHash());
}

export function useMode(): Mode {
  return useRoute().mode;
}
