import { COLS, ROWS, TILE, type Cell } from "./map";

/** The player's collision box: their feet, not their whole sprite, so they can walk "behind" tree tops. */
export const FEET = { halfW: 4, height: 5 };

export interface Vec {
  x: number;
  y: number;
}

/** Tile under a world point. */
export function cellAt(p: Vec): Cell {
  return { x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) };
}

/** World point a player stands on when centred in a tile (feet slightly below the middle). */
export function standPoint(c: Cell): Vec {
  return { x: c.x * TILE + TILE / 2, y: c.y * TILE + TILE - 3 };
}

function feetHitSolid(solid: boolean[][], p: Vec): boolean {
  const left = p.x - FEET.halfW;
  const right = p.x + FEET.halfW - 0.001;
  const top = p.y - FEET.height;
  const bottom = p.y - 0.001;
  for (let ty = Math.floor(top / TILE); ty <= Math.floor(bottom / TILE); ty++) {
    for (let tx = Math.floor(left / TILE); tx <= Math.floor(right / TILE); tx++) {
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS || solid[ty][tx]) return true;
    }
  }
  return false;
}

/**
 * Moves the feet box by (dx, dy), one axis at a time, so walking diagonally into a wall slides along it
 * instead of sticking.
 */
export function move(solid: boolean[][], p: Vec, dx: number, dy: number): Vec {
  let next = { x: p.x + dx, y: p.y };
  if (feetHitSolid(solid, next)) next = { x: p.x, y: p.y };
  const withY = { x: next.x, y: next.y + dy };
  if (!feetHitSolid(solid, withY)) next = withY;
  return next;
}

/** Unit vector from keyboard state; diagonals are normalised so they aren't faster. */
export function inputDirection(left: boolean, right: boolean, up: boolean, down: boolean): Vec {
  const x = (right ? 1 : 0) - (left ? 1 : 0);
  const y = (down ? 1 : 0) - (up ? 1 : 0);
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
