// The town, as data. One cell = one 16px tile. Pure functions only, so it can be tested without a canvas.

export const TILE = 16;
export const COLS = 40;
export const ROWS = 28;

export type Ground = "grass" | "path" | "stone" | "tree" | "bush" | "well" | "sign";

export type BuildingStyle = "red" | "grey" | "gate";

export interface Building {
  id: string;
  name: string;
  /** Top-left tile. */
  x: number;
  y: number;
  w: number;
  h: number;
  style: BuildingStyle;
}

export interface Cell {
  x: number;
  y: number;
}

/** Every building in town. Doors sit in the middle of the bottom row; you enter from the tile below. */
export const BUILDINGS: Building[] = [
  { id: "olympiad", name: "Olympiad Gate", x: 18, y: 2, w: 3, h: 2, style: "gate" },
  { id: "library", name: "Library", x: 3, y: 5, w: 5, h: 3, style: "red" },
  { id: "microscope", name: "Microscope", x: 11, y: 5, w: 5, h: 3, style: "grey" },
  { id: "paris", name: "Paris Window", x: 24, y: 5, w: 5, h: 3, style: "grey" },
  { id: "card-room", name: "Card Room", x: 32, y: 5, w: 5, h: 3, style: "red" },
  { id: "trophy", name: "Trophy Hall", x: 3, y: 12, w: 5, h: 3, style: "grey" },
  { id: "zone", name: "The Zone", x: 32, y: 12, w: 5, h: 3, style: "red" },
  { id: "satya", name: "Satya Desk", x: 11, y: 19, w: 5, h: 3, style: "grey" },
  { id: "pruning", name: "Pruning Lab", x: 24, y: 19, w: 5, h: 3, style: "red" },
  { id: "kahiye", name: "Kahiye Booth", x: 33, y: 19, w: 3, h: 3, style: "grey" },
];

export const SPAWN: Cell = { x: 19, y: 25 };

export function doorOf(b: Building): Cell {
  return { x: b.x + Math.floor(b.w / 2), y: b.y + b.h - 1 };
}

/** The tile you stand on to go in. */
export function entranceOf(b: Building): Cell {
  const d = doorOf(b);
  return { x: d.x, y: d.y + 1 };
}

export function buildingById(id: string): Building | undefined {
  return BUILDINGS.find((b) => b.id === id);
}

function fillRect(g: Ground[][], x0: number, y0: number, w: number, h: number, t: Ground) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) g[y][x] = t;
}

/** Fixed decoration spots, so the town looks the same for everyone. */
const TREES: [number, number][] = [
  [10, 3], [14, 2], [24, 2], [29, 3], [35, 2], [2, 10], [9, 11], [12, 12], [27, 12], [30, 11],
  [37, 10], [4, 19], [6, 20], [9, 18], [22, 18], [30, 18], [2, 24], [7, 25], [13, 25], [26, 25], [32, 25], [37, 24],
];
const BUSHES: [number, number][] = [
  [8, 6], [16, 7], [23, 6], [31, 7], [8, 13], [31, 14], [16, 20], [29, 20], [37, 20], [11, 13], [28, 13],
];

export function buildGround(): Ground[][] {
  const g: Ground[][] = Array.from({ length: ROWS }, () => Array<Ground>(COLS).fill("grass"));

  // Border of trees.
  for (let x = 0; x < COLS; x++) {
    g[0][x] = "tree";
    g[ROWS - 1][x] = "tree";
  }
  for (let y = 0; y < ROWS; y++) {
    g[y][0] = "tree";
    g[y][COLS - 1] = "tree";
  }

  // Streets: three avenues under each row of doors, joined by a central spine and two side lanes.
  fillRect(g, 2, 8, 36, 2, "path");
  fillRect(g, 2, 15, 36, 2, "path");
  fillRect(g, 2, 22, 36, 2, "path");
  fillRect(g, 19, 4, 2, 23, "path");
  fillRect(g, 9, 8, 2, 16, "path");
  fillRect(g, 29, 8, 2, 16, "path");

  // The plaza, with a well in the middle.
  fillRect(g, 16, 10, 8, 5, "path");
  g[12][19] = "well";
  g[12][20] = "well";

  for (const [x, y] of TREES) if (g[y][x] === "grass") g[y][x] = "tree";
  for (const [x, y] of BUSHES) if (g[y][x] === "grass") g[y][x] = "bush";
  g[25][21] = "sign";

  return g;
}

const SOLID_GROUND = new Set<Ground>(["tree", "bush", "well", "sign"]);

/** Builds the walkability grid: ground obstacles plus every building footprint. */
export function buildSolid(ground: Ground[][]): boolean[][] {
  const solid = ground.map((row) => row.map((t) => SOLID_GROUND.has(t)));
  for (const b of BUILDINGS) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) solid[y][x] = true;
  }
  return solid;
}

const key = (c: Cell) => c.y * COLS + c.x;

/** Shortest walkable route between two tiles (4-directional), or null if there isn't one. Includes both ends. */
export function findPath(solid: boolean[][], from: Cell, to: Cell): Cell[] | null {
  const inBounds = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < COLS && c.y < ROWS;
  if (!inBounds(to) || solid[to.y][to.x]) return null;
  const prev = new Map<number, Cell | null>([[key(from), null]]);
  const queue: Cell[] = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.x === to.x && cur.y === to.y) {
      const route: Cell[] = [];
      for (let c: Cell | null = cur; c; c = prev.get(key(c)) ?? null) route.unshift(c);
      return route;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: cur.x + dx, y: cur.y + dy };
      if (!inBounds(n) || solid[n.y][n.x] || prev.has(key(n))) continue;
      prev.set(key(n), cur);
      queue.push(n);
    }
  }
  return null;
}

/** Nearest walkable tile to a point, searching outward. Used when someone taps on a tree or a roof. */
export function nearestWalkable(solid: boolean[][], c: Cell): Cell | null {
  for (let r = 0; r < Math.max(COLS, ROWS); r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = c.x + dx;
        const y = c.y + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS && !solid[y][x]) return { x, y };
      }
    }
  }
  return null;
}

export function buildingAt(c: Cell): Building | undefined {
  return BUILDINGS.find((b) => c.x >= b.x && c.x < b.x + b.w && c.y >= b.y && c.y < b.y + b.h);
}

export function buildingAtEntrance(c: Cell): Building | undefined {
  return BUILDINGS.find((b) => {
    const e = entranceOf(b);
    return e.x === c.x && e.y === c.y;
  });
}
