import type { Vec } from "./physics";

export type Facing = "down" | "up" | "left" | "right";

/**
 * Ninja Adventure character sheets are 4 columns wide, one per facing (down, up, left, right),
 * and the first 4 rows are the walk cycle. Frame index = row * 4 + column.
 */
const COLUMN: Record<Facing, number> = { down: 0, up: 1, left: 2, right: 3 };
export const SHEET_COLS = 4;
export const SHEET_ROWS = 7;
const WALK_ROWS = 4;
/** Steps per second; at the town's walking speed this keeps feet from sliding. */
export const WALK_FPS = 8;

/** Which way to face for a movement direction. Standing still keeps the old facing. */
export function facingFrom(dir: Vec, previous: Facing): Facing {
  if (!dir.x && !dir.y) return previous;
  if (Math.abs(dir.x) >= Math.abs(dir.y)) return dir.x < 0 ? "left" : "right";
  return dir.y < 0 ? "up" : "down";
}

/** Sprite-sheet frame for a facing, given how long the character has been walking. */
export function walkFrame(facing: Facing, walkTime: number, moving: boolean): number {
  const row = moving ? Math.floor(walkTime * WALK_FPS) % WALK_ROWS : 0;
  return row * SHEET_COLS + COLUMN[facing];
}
