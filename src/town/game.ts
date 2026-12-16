import kaplay, { type GameObj, type KAPLAYCtx } from "kaplay";
import {
  BUILDINGS,
  COLS,
  ROWS,
  SPAWN,
  TILE,
  buildGround,
  buildSolid,
  buildingAt,
  buildingAtEntrance,
  buildingById,
  doorOf,
  entranceOf,
  findPath,
  nearestWalkable,
  type Building,
  type Cell,
  type Ground,
} from "./map";
import { cellAt, inputDirection, move, standPoint, type Vec } from "./physics";
import { attachHeldKeys, HeldKeys } from "./input";
import { facingFrom, SHEET_COLS, SHEET_ROWS, walkFrame, type Facing } from "./anim";

// Tile indices in Kenney's Tiny Town (12 × 11) and Tiny Dungeon sheets.
const T = {
  grass: [0, 0, 0, 0, 1, 0, 0, 2],
  path: [12, 13, 14, 24, 25, 26, 36, 37, 38],
  stone: 43,
  tree: 16, // tile 4 is the same green as the grass, so only its outline shows

  bush: 5,
  well: 92,
  sign: 83,
  red: { roofTop: [52, 53, 54], roofBottom: [64, 65, 66], wall: 84, plain: 73, door: 86 },
  grey: { roofTop: [48, 49, 50], roofBottom: [60, 61, 62], wall: 88, plain: 77, door: 90 },
  gate: [[111, 112, 113], [123, 124, 125]],
};
const PIXEL_FONT = "Silkscreen";
const SPEED = 72; // world px per second

export interface TownCallbacks {
  /** The player is standing at a door (or walked away from one). */
  onNear(id: string | null): void;
  /** The player went in. */
  onEnter(id: string): void;
}

export interface TownHandle {
  setFrozen(frozen: boolean): void;
  /** Stops the game loop while the town is off screen (see instance.ts). */
  setPaused(paused: boolean): void;
  /** Put the player back outside a building, facing the street. */
  placeAt(id: string): void;
  enterNearby(): void;
  destroy(): void;
}

/** Picks the left/middle/right piece of a 3-part row for position i of n. */
function edgePick(parts: number[], i: number, n: number) {
  return i === 0 ? parts[0] : i === n - 1 ? parts[2] : parts[1];
}

/** Chooses the dirt tile whose grass edges match the neighbours. */
function pathFrame(g: Ground[][], x: number, y: number) {
  const isPath = (xx: number, yy: number) => g[yy]?.[xx] === "path" || g[yy]?.[xx] === "stone" || buildingAtEntranceCell(xx, yy);
  const row = !isPath(x, y - 1) ? 0 : !isPath(x, y + 1) ? 2 : 1;
  const col = !isPath(x - 1, y) ? 0 : !isPath(x + 1, y) ? 2 : 1;
  return T.path[row * 3 + col];
}

function buildingAtEntranceCell(x: number, y: number) {
  // Treat a door as path, so the street runs right up to it without a grass lip.
  return BUILDINGS.some((b) => {
    const d = doorOf(b);
    return d.x === x && d.y === y;
  });
}

function hash(x: number, y: number) {
  return ((x * 73856093) ^ (y * 19349663)) >>> 0;
}

export function startTown(canvas: HTMLCanvasElement, cb: TownCallbacks): TownHandle {
  const k: KAPLAYCtx = kaplay({
    canvas,
    global: false,
    background: "#14110f",
    crisp: true,
    texFilter: "nearest",
    debug: false,
    loadingScreen: false,
    focus: true,
    touchToMouse: true,
    pixelDensity: Math.min(window.devicePixelRatio || 1, 2),
  });

  if (import.meta.env.DEV) (window as unknown as { __town: KAPLAYCtx }).__town = k;

  k.loadSprite("town", `${import.meta.env.BASE_URL}assets/kenney/tiny-town.png`, { sliceX: 12, sliceY: 11 });
  // Ninja Adventure (CC0): 4 facings × a 4-frame walk cycle, so the legs actually move.
  k.loadSprite("hero", `${import.meta.env.BASE_URL}assets/ninja-adventure/hero.png`, { sliceX: SHEET_COLS, sliceY: SHEET_ROWS });
  // Kaplay's loadFont() draws this font as black boxes, so use the copy the page already loads via CSS,
  // and wait for it before anything draws text.
  k.load(document.fonts.load(`8px ${PIXEL_FONT}`).then(() => undefined));

  const ground = buildGround();
  const solid = buildSolid(ground);
  const held = new HeldKeys();
  const detachKeys = attachHeldKeys(held);

  let frozen = false;
  let near: Building | undefined;
  let route: Cell[] = [];
  let autoEnter: string | null = null;
  let facing: Facing = "down";
  let walkTime = 0;

  k.onLoad(() => {
    const tile = (frame: number, x: number, y: number, z = 0) =>
      k.add([k.sprite("town", { frame }), k.pos(x * TILE, y * TILE), k.z(z)]);

    // Ground.
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const t = ground[y][x];
        if (t === "path") tile(pathFrame(ground, x, y), x, y);
        else if (t === "stone") tile(T.stone, x, y);
        else tile(T.grass[hash(x, y) % T.grass.length], x, y);
        // Things standing on the ground sort by their bottom edge, like the player.
        if (t === "tree") tile(T.tree, x, y, (y + 1) * TILE);
        if (t === "bush") tile(T.bush, x, y, (y + 1) * TILE);
        if (t === "well") tile(T.well, x, y, (y + 1) * TILE);
        if (t === "sign") tile(T.sign, x, y, (y + 1) * TILE);
      }
    }

    // Buildings.
    for (const b of BUILDINGS) {
      const z = (b.y + b.h) * TILE;
      if (b.style === "gate") {
        T.gate.forEach((row, r) => row.forEach((f, c) => tile(f, b.x + c, b.y + r, z)));
      } else {
        const s = T[b.style];
        const door = doorOf(b);
        for (let c = 0; c < b.w; c++) {
          tile(edgePick(s.roofTop, c, b.w), b.x + c, b.y, z);
          for (let r = 1; r < b.h - 1; r++) tile(edgePick(s.roofBottom, c, b.w), b.x + c, b.y + r, z);
          const wall = b.x + c === door.x ? s.door : c % 2 === 0 ? s.wall : s.plain;
          tile(wall, b.x + c, b.y + b.h - 1, z);
        }
      }
      // Name sign over the roof.
      const label = k.add([
        k.text(b.name.toUpperCase(), { size: 8, font: PIXEL_FONT }),
        k.pos((b.x + b.w / 2) * TILE, b.y * TILE - 2),
        k.anchor("bot"),
        k.color(244, 239, 230),
        k.z(10_000),
      ]);
      k.add([
        k.rect(label.width + 6, 11, { radius: 2 }),
        k.pos(label.pos.x, label.pos.y + 1),
        k.anchor("bot"),
        k.color(20, 17, 15),
        k.opacity(0.75),
        k.z(9_999),
      ]);
    }

    const start = standPoint(SPAWN);
    const player: GameObj = k.add([
      k.sprite("hero", { frame: walkFrame("down", 0, false) }),
      k.pos(start.x, start.y),
      k.anchor("bot"),
      k.z(start.y),
    ]);
    let pos: Vec = { ...start };

    const view = () => {
      const scale = Math.max(2, Math.min(4, Math.floor(Math.min(k.width() / (TILE * 18), k.height() / (TILE * 12)))));
      k.camScale(scale, scale);
      const halfW = k.width() / scale / 2;
      const halfH = k.height() / scale / 2;
      const worldW = COLS * TILE;
      const worldH = ROWS * TILE;
      const cx = worldW > halfW * 2 ? Math.min(Math.max(pos.x, halfW), worldW - halfW) : worldW / 2;
      const cy = worldH > halfH * 2 ? Math.min(Math.max(pos.y - 8, halfH), worldH - halfH) : worldH / 2;
      k.camPos(Math.round(cx * scale) / scale, Math.round(cy * scale) / scale);
    };

    const enter = (b: Building) => {
      route = [];
      autoEnter = null;
      cb.onEnter(b.id);
    };

    const setNear = () => {
      const now = buildingAtEntrance(cellAt(pos));
      if (now !== near) {
        near = now;
        cb.onNear(now?.id ?? null);
      }
    };

    k.onUpdate(() => {
      const dt = Math.min(k.dt(), 0.05);
      let dir: Vec = { x: 0, y: 0 };

      if (!frozen) {
        const keys = inputDirection(
          held.has("arrowleft", "a"),
          held.has("arrowright", "d"),
          held.has("arrowup", "w"),
          held.has("arrowdown", "s"),
        );
        if (keys.x || keys.y) {
          route = [];
          autoEnter = null;
          dir = keys;
          // Walking up into a door goes in.
          if (keys.y < 0 && near) {
            enter(near);
            return;
          }
        } else if (route.length) {
          const target = standPoint(route[0]);
          const dx = target.x - pos.x;
          const dy = target.y - pos.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 1.5) {
            pos = target;
            route.shift();
            if (!route.length && autoEnter) {
              setNear();
              const b = buildingById(autoEnter);
              if (b) enter(b);
              return;
            }
          } else {
            dir = { x: dx / dist, y: dy / dist };
          }
        }
      }

      if (dir.x || dir.y) {
        const step = Math.min(SPEED * dt, route.length ? Math.hypot(standPoint(route[0]).x - pos.x, standPoint(route[0]).y - pos.y) : Infinity);
        pos = move(solid, pos, dir.x * step, dir.y * step);
        walkTime += dt;
      } else {
        walkTime = 0;
      }

      player.pos.x = pos.x;
      facing = facingFrom(dir, facing);
      player.pos.y = pos.y;
      player.frame = walkFrame(facing, walkTime, walkTime > 0);
      player.z = pos.y;
      setNear();
      view();
    });

    k.onKeyPress(["enter", "space"], () => {
      if (!frozen && near) enter(near);
    });

    // Tap or click: walk there. Tapping a building walks to its door and goes in.
    // Read the position from the pointer event itself: Kaplay's mousePos() only updates on movement,
    // so a tap that wasn't preceded by a move would read as (0, 0).
    onTap = (e: PointerEvent) => {
      if (frozen || e.button > 0) return;
      const r = canvas.getBoundingClientRect();
      const screen = k.vec2(((e.clientX - r.left) / r.width) * k.width(), ((e.clientY - r.top) / r.height) * k.height());
      const world = k.toWorld(screen);
      const c = cellAt(world);
      const b = buildingAt(c);
      let goal: Cell | null;
      if (b) {
        goal = entranceOf(b);
        autoEnter = b.id;
      } else {
        goal = nearestWalkable(solid, c);
        autoEnter = null;
      }
      if (!goal) return;
      const found = findPath(solid, cellAt(pos), goal);
      route = found ? found.slice(1) : [];
      if (found && found.length === 1 && autoEnter) {
        const target = buildingById(autoEnter);
        if (target) enter(target);
      }
    };
    canvas.addEventListener("pointerdown", onTap);
    if (import.meta.env.DEV) {
      (window as unknown as { __townState: () => unknown }).__townState = () => ({ frozen, route, pos, near: near?.id, autoEnter });
    }

    placeNow = (id: string) => {
      const b = buildingById(id);
      if (!b) return;
      pos = standPoint(entranceOf(b));
      route = [];
      autoEnter = null;
      setNear();
      view();
    };
    enterNow = () => {
      if (near) enter(near);
    };
    if (pendingPlace) placeNow(pendingPlace);

    view();
  });

  // Calls that arrive before the art has loaded are remembered and applied once it has.
  let pendingPlace: string | null = null;
  let placeNow: ((id: string) => void) | null = null;
  let enterNow: (() => void) | null = null;
  let onTap: ((e: PointerEvent) => void) | null = null;

  const handle: TownHandle = {
    setFrozen(f) {
      frozen = f;
      // Keys held when a room opens are released while focus is elsewhere; start clean either way.
      held.clear();
      if (f) {
        route = [];
        autoEnter = null;
      } else {
        canvas.focus();
      }
    },
    setPaused(p) {
      k.debug.paused = p;
      handle.setFrozen(p);
    },
    placeAt(id) {
      if (placeNow) placeNow(id);
      else pendingPlace = id;
    },
    enterNearby() {
      enterNow?.();
    },
    destroy() {
      if (onTap) canvas.removeEventListener("pointerdown", onTap);
      detachKeys();
      k.quit();
    },
  };
  return handle;
}
