import { describe, expect, it } from "vitest";
import { facingFrom, walkFrame, WALK_FPS, type Facing } from "./anim";

// Ninja Adventure character sheets: 4 columns (down, up, left, right) × rows of frames; rows 0-3 are the walk cycle.
const col: Record<Facing, number> = { down: 0, up: 1, left: 2, right: 3 };

describe("walk animation", () => {
  it("faces the way you move, preferring the stronger axis", () => {
    expect(facingFrom({ x: 0, y: 1 }, "up")).toBe("down");
    expect(facingFrom({ x: 0, y: -1 }, "down")).toBe("up");
    expect(facingFrom({ x: -1, y: 0.2 }, "down")).toBe("left");
    expect(facingFrom({ x: 0.7, y: 0.7 }, "up")).toBe("right");
  });

  it("keeps the last facing when standing still", () => {
    expect(facingFrom({ x: 0, y: 0 }, "left")).toBe("left");
  });

  it("stands on the first frame of its column when idle", () => {
    for (const f of Object.keys(col) as Facing[]) expect(walkFrame(f, 3.7, false)).toBe(col[f]);
  });

  it("cycles through 4 different frames of the same column while walking", () => {
    for (const f of Object.keys(col) as Facing[]) {
      const frames = [0, 1, 2, 3].map((i) => walkFrame(f, (i + 0.5) / WALK_FPS, true));
      expect(new Set(frames).size, `${f} legs don't move`).toBe(4);
      for (const fr of frames) expect(fr % 4).toBe(col[f]);
      // And it loops.
      expect(walkFrame(f, 4.5 / WALK_FPS, true)).toBe(frames[0]);
    }
  });
});
