import { describe, expect, it } from "vitest";
import { buildGround, buildSolid, SPAWN, TILE } from "./map";
import { cellAt, inputDirection, move, standPoint } from "./physics";

const solid = buildSolid(buildGround());

describe("physics", () => {
  it("normalises diagonal input", () => {
    const d = inputDirection(false, true, true, false);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
    expect(inputDirection(true, true, false, false)).toEqual({ x: 0, y: 0 });
  });

  it("walks freely on open ground", () => {
    const start = standPoint(SPAWN);
    const end = move(solid, start, 0, -4);
    expect(end.y).toBe(start.y - 4);
  });

  it("stops at the map edge (the tree border)", () => {
    let p = standPoint({ x: 1, y: 9 });
    for (let i = 0; i < 50; i++) p = move(solid, p, -1, 0);
    expect(cellAt({ x: p.x - 4, y: p.y }).x).toBe(1);
  });

  it("slides along a wall when walking diagonally into it", () => {
    // Stand on the avenue right under the Library's wall and push up-right.
    let p = standPoint({ x: 4, y: 8 });
    const startX = p.x;
    for (let i = 0; i < 10; i++) p = move(solid, p, 1, -1);
    expect(p.x).toBeGreaterThan(startX);
    expect(cellAt(p).y).toBe(8);
  });

  it("puts the stand point inside its tile", () => {
    const c = { x: 5, y: 9 };
    expect(cellAt(standPoint(c))).toEqual(c);
    expect(standPoint(c).y).toBeLessThan((c.y + 1) * TILE);
  });
});
