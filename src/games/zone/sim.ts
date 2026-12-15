// The Zone: survive 30 seconds in a shrinking circle while bots hunt you. A nod to ApexBastion, Russel's
// battle-royale bot (2nd of 418): the bots here use two of its ideas, written from scratch: they aim
// where you're going, not where you are, and they keep themselves inside the zone.
// The circle is the arena: you can't leave it, so the only threat is less and less room to dodge in.
// Pure and seeded, so it can be tested without a canvas.

export const ARENA = { w: 600, h: 400 };
export const DURATION = 30;
const CENTER = { x: ARENA.w / 2, y: ARENA.h / 2 };
const R_START = 195; // fits the 600×400 arena
const PLAYER_R = 9;
const BOT_R = 9;
const INVULNERABLE = 1; // seconds after a hit
const KNOCKBACK = 90;

/** Difficulty knobs, in one place so balance can be tested and tuned. */
export interface Config {
  rEnd: number;
  playerSpeed: number;
  botSpeed: number;
  botLead: number; // seconds of the player's motion the bots aim ahead
  hitDamage: number;
  bots: number;
  lateBotAt: number; // the last bot joins partway through
  stun: number; // a bot that lands a hit is knocked back and stunned this long
}

export const DEFAULTS: Config = {
  rEnd: 95,
  playerSpeed: 170,
  botSpeed: 90,
  botLead: 0.45,
  hitDamage: 25,
  bots: 4,
  lateBotAt: 12,
  stun: 1.2,
};

export interface Vec {
  x: number;
  y: number;
}
export interface Bot extends Vec {
  stun: number;
  /** Seconds into the round when it starts hunting. */
  joins: number;
}
export type Input = Vec; // desired direction, each axis in [-1, 1]

export interface Game {
  t: number;
  hp: number;
  status: "playing" | "won" | "lost";
  player: Vec & { vx: number; vy: number };
  bots: Bot[];
  invulnerable: number;
  hits: number;
  cfg: Config;
}

/** Small seeded RNG (mulberry32), so a seed always deals the same spawn points. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function zoneRadius(t: number, rEnd = DEFAULTS.rEnd): number {
  const k = Math.min(1, Math.max(0, t / DURATION));
  // Eases in: slow at first, tighter towards the end, like a real zone.
  return R_START - (R_START - rEnd) * k * k * (3 - 2 * k);
}

export function newGame(seed: number, cfg: Config = DEFAULTS): Game {
  const r = rng(seed);
  const bots: Bot[] = [];
  for (let i = 0; i < cfg.bots; i++) {
    const angle = (i / cfg.bots) * Math.PI * 2 + r() * 0.8;
    bots.push({ x: CENTER.x + Math.cos(angle) * 210, y: CENTER.y + Math.sin(angle) * 150, stun: 0, joins: i === cfg.bots - 1 ? cfg.lateBotAt : 0 });
  }
  return {
    t: 0,
    hp: 100,
    status: "playing",
    player: { ...CENTER, vx: 0, vy: 0 },
    bots,
    invulnerable: 0,
    hits: 0,
    cfg,
  };
}

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

/** Pulls a point back inside the circle of radius r around the centre. */
function insideCircle(p: Vec, r: number): Vec {
  const d = dist(p, CENTER);
  if (d <= r) return p;
  return { x: CENTER.x + ((p.x - CENTER.x) / d) * r, y: CENTER.y + ((p.y - CENTER.y) / d) * r };
}

export function step(g: Game, input: Input, dt: number): Game {
  if (g.status !== "playing") return g;
  const { cfg } = g;
  const t = g.t + dt;
  const radius = zoneRadius(t, cfg.rEnd);

  // Player
  const len = Math.hypot(input.x, input.y) || 1;
  const ix = input.x / Math.max(1, len);
  const iy = input.y / Math.max(1, len);
  const vx = ix * cfg.playerSpeed;
  const vy = iy * cfg.playerSpeed;
  const player = { ...insideCircle({ x: g.player.x + vx * dt, y: g.player.y + vy * dt }, radius - PLAYER_R), vx, vy };

  // Bots: chase the player's predicted position, pulled back in when the zone pushes them out.
  const aim = { x: player.x + vx * cfg.botLead, y: player.y + vy * cfg.botLead };
  const bots: Bot[] = g.bots.map((b, i) => {
    if (t < b.joins || b.stun > 0) return { ...b, stun: Math.max(0, b.stun - dt) };
    let dx = aim.x - b.x;
    let dy = aim.y - b.y;
    // A little spread so they don't stack into one blob.
    for (const [j, o] of g.bots.entries()) {
      if (j === i) continue;
      const d = dist(b, o);
      if (d < 30 && d > 0) {
        dx += ((b.x - o.x) / d) * 60;
        dy += ((b.y - o.y) / d) * 60;
      }
    }
    const l = Math.hypot(dx, dy) || 1;
    // They speed up a little as the round goes on.
    const speed = cfg.botSpeed * (1 + 0.15 * (t / DURATION));
    return { ...b, ...insideCircle({ x: b.x + (dx / l) * speed * dt, y: b.y + (dy / l) * speed * dt }, radius - BOT_R) };
  });

  // Damage
  let hp = g.hp;
  let invulnerable = Math.max(0, g.invulnerable - dt);
  let hits = g.hits;
  const hitter = invulnerable ? -1 : bots.findIndex((b) => t >= b.joins && dist(b, player) < PLAYER_R + BOT_R);
  if (hitter >= 0) {
    hp -= cfg.hitDamage;
    hits += 1;
    invulnerable = INVULNERABLE;
    // Knock the bot that hit back along the line it came in on, and stun it.
    const b = bots[hitter];
    const d = dist(b, player) || 1;
    bots[hitter] = {
      ...b,
      ...insideCircle({ x: b.x + ((b.x - player.x) / d) * KNOCKBACK, y: b.y + ((b.y - player.y) / d) * KNOCKBACK }, radius - BOT_R),
      stun: cfg.stun,
    };
  }

  const status = hp <= 0 ? "lost" : t >= DURATION ? "won" : "playing";
  return { t: Math.min(t, DURATION), hp: Math.max(0, hp), status, player, bots, invulnerable, hits, cfg };
}

export const RADII = { player: PLAYER_R, bot: BOT_R };
export { CENTER };
