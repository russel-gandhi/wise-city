import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { BUILDINGS } from "./map";
import { ROOMS, roomById } from "../rooms/rooms";
import plaques from "../data/plaques.json";
import { Plaque } from "./Plaque";
import { parseHash } from "../useMode";
import { hasGame } from "../games";

afterEach(cleanup);

const words = (s: string) => s.trim().split(/\s+/).length;
const plaqueMap = plaques as Record<string, { what: string; play: string }>;

describe("town wiring", () => {
  it("has a room and a plaque for every building, and nothing extra", () => {
    const ids = BUILDINGS.map((b) => b.id).sort();
    expect(ROOMS.map((r) => r.id).sort()).toEqual(ids);
    expect(Object.keys(plaqueMap).sort()).toEqual(ids);
  });

  it("says what each building is and how to play, briefly", () => {
    for (const [id, p] of Object.entries(plaqueMap)) {
      expect(p.what.trim(), `${id} has no "what"`).not.toBe("");
      expect(p.play.trim(), `${id} has no "how to play"`).not.toBe("");
      // A plaque is read standing at a door: keep it to a glance.
      expect(words(p.what) + words(p.play), `${id} plaque is too long`).toBeLessThanOrEqual(45);
    }
  });

  it("says 'Coming soon' exactly when a booth's game isn't built yet", () => {
    for (const room of ROOMS.filter((r) => r.kind === "soon")) {
      const play = plaqueMap[room.id].play;
      if (hasGame(room.id)) expect(play, `${room.id} has a game but its plaque says "Coming soon"`).not.toMatch(/Coming soon/);
      else expect(play, `${room.id} promises a game that doesn't exist yet`).toMatch(/Coming soon/);
    }
  });

  it("labels game buildings 'How to play' and the rest 'Inside'", () => {
    render(<Plaque id="zone" name="The Zone" />);
    expect(screen.getByText("How to play")).toBeTruthy();
    cleanup();
    render(<Plaque id="library" />);
    expect(screen.getByText("Inside")).toBeTruthy();
  });

  it("renders every room without crashing, and every room links somewhere", () => {
    for (const room of ROOMS) {
      const { container } = render(<>{room.body()}</>);
      expect(container.querySelectorAll("a[href]").length, `${room.id} has no links`).toBeGreaterThan(0);
      cleanup();
    }
  });

  it("routes #/town/<room> deep links", () => {
    expect(parseHash("#/town")).toEqual({ mode: "town" });
    expect(parseHash("#/town/library")).toEqual({ mode: "town", room: "library" });
    expect(parseHash("#/cv")).toEqual({ mode: "cv" });
    expect(parseHash("#/town/../cv")).toEqual({ mode: "arena" });
    expect(roomById("nope")).toBeUndefined();
  });
});
