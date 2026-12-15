import { afterEach, describe, expect, it, vi } from "vitest";

const started: HTMLCanvasElement[] = [];
const paused: boolean[] = [];

vi.mock("./game", () => ({
  startTown: (canvas: HTMLCanvasElement) => {
    started.push(canvas);
    return {
      setFrozen() {},
      setPaused(p: boolean) {
        paused.push(p);
      },
      placeAt() {},
      enterNearby() {},
      destroy() {},
    };
  },
}));

import { acquireTown, releaseTown } from "./instance";

afterEach(() => releaseTown());

const noop = { onNear() {}, onEnter() {} };

describe("one game engine per page", () => {
  // Starting Kaplay a second time in the same page (leave the town for the CV, come back) breaks its
  // text and textures: the building signs turn into black boxes.
  it("reuses the same engine and canvas when you come back to the town", () => {
    const first = document.createElement("div");
    const a = acquireTown(first, noop);
    releaseTown();
    const second = document.createElement("div");
    const b = acquireTown(second, noop);

    expect(started).toHaveLength(1);
    expect(b.canvas).toBe(a.canvas);
    expect(second.contains(b.canvas)).toBe(true);
    expect(first.contains(a.canvas)).toBe(false);
  });

  it("pauses the engine while the town isn't on screen", () => {
    const host = document.createElement("div");
    acquireTown(host, noop);
    releaseTown();
    expect(paused.at(-1)).toBe(true);
    acquireTown(host, noop);
    expect(paused.at(-1)).toBe(false);
  });

  it("sends game events to whichever component is mounted now", () => {
    const host = document.createElement("div");
    const old = { onNear: vi.fn(), onEnter: vi.fn() };
    acquireTown(host, old);
    releaseTown();
    const now = { onNear: vi.fn(), onEnter: vi.fn() };
    const t = acquireTown(host, now);
    t.relay.onEnter("library");
    expect(now.onEnter).toHaveBeenCalledWith("library");
    expect(old.onEnter).not.toHaveBeenCalled();
  });
});
