import { describe, expect, it } from "vitest";
import {
  BUILDINGS,
  COLS,
  ROWS,
  SPAWN,
  buildGround,
  buildSolid,
  buildingAtEntrance,
  entranceOf,
  findPath,
  nearestWalkable,
} from "./map";

const solid = buildSolid(buildGround());

describe("town map", () => {
  it("has the right size", () => {
    expect(solid.length).toBe(ROWS);
    for (const row of solid) expect(row.length).toBe(COLS);
  });

  it("spawns the player on a walkable tile", () => {
    expect(solid[SPAWN.y][SPAWN.x]).toBe(false);
  });

  it("can reach every building's door from spawn", () => {
    for (const b of BUILDINGS) {
      const e = entranceOf(b);
      expect(solid[e.y][e.x], `${b.id} entrance is blocked`).toBe(false);
      expect(findPath(solid, SPAWN, e), `${b.id} is unreachable`).not.toBeNull();
    }
  });

  it("keeps buildings inside the map and apart from each other", () => {
    const taken = new Set<string>();
    for (const b of BUILDINGS) {
      expect(b.x).toBeGreaterThan(0);
      expect(b.y).toBeGreaterThan(0);
      expect(b.x + b.w).toBeLessThan(COLS);
      expect(b.y + b.h).toBeLessThan(ROWS);
      for (let y = b.y; y < b.y + b.h; y++) {
        for (let x = b.x; x < b.x + b.w; x++) {
          expect(taken.has(`${x},${y}`), `${b.id} overlaps another building`).toBe(false);
          taken.add(`${x},${y}`);
        }
      }
    }
  });

  it("gives each building a unique id and a unique entrance", () => {
    expect(new Set(BUILDINGS.map((b) => b.id)).size).toBe(BUILDINGS.length);
    for (const b of BUILDINGS) expect(buildingAtEntrance(entranceOf(b))?.id).toBe(b.id);
  });

  it("finds a path that only steps on walkable, adjacent tiles", () => {
    const route = findPath(solid, SPAWN, entranceOf(BUILDINGS[0]))!;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1];
      const b = route[i];
      expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBe(1);
      expect(solid[b.y][b.x]).toBe(false);
    }
  });

  it("returns null for an unwalkable target and snaps taps to the nearest walkable tile", () => {
    expect(findPath(solid, SPAWN, { x: 0, y: 0 })).toBeNull();
    const snapped = nearestWalkable(solid, { x: 0, y: 0 })!;
    expect(solid[snapped.y][snapped.x]).toBe(false);
  });
});
