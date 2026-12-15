import { describe, expect, it } from "vitest";
import { ARENA, DURATION, newGame, step, zoneRadius, type Input } from "./sim";

const still: Input = { x: 0, y: 0 };
const run = (seed: number, seconds: number, input: (t: number) => Input = () => still) => {
  let g = newGame(seed);
  for (let t = 0; t < seconds && g.status === "playing"; t += 1 / 60) g = step(g, input(t), 1 / 60);
  return g;
};

describe("The Zone simulation", () => {
  it("shrinks the safe zone steadily over the round", () => {
    let last = Infinity;
    for (let t = 0; t <= DURATION; t += 1) {
      const r = zoneRadius(t);
      expect(r).toBeLessThanOrEqual(last);
      last = r;
    }
    expect(zoneRadius(DURATION)).toBeLessThan(zoneRadius(0) / 2);
  });

  it("is deterministic for a seed", () => {
    expect(run(7, 5)).toEqual(run(7, 5));
  });

  it("keeps the player inside the arena", () => {
    const g = run(1, 3, () => ({ x: -1, y: -1 }));
    expect(g.player.x).toBeGreaterThanOrEqual(0);
    expect(g.player.y).toBeGreaterThanOrEqual(0);
    expect(g.player.x).toBeLessThanOrEqual(ARENA.w);
    expect(g.player.y).toBeLessThanOrEqual(ARENA.h);
  });

  it("keeps everyone inside the shrinking circle", () => {
    const g = run(4, 20, () => ({ x: 1, y: 0.3 }));
    const r = zoneRadius(g.t);
    expect(Math.hypot(g.player.x - ARENA.w / 2, g.player.y - ARENA.h / 2)).toBeLessThanOrEqual(r + 0.001);
    for (const b of g.bots) expect(Math.hypot(b.x - ARENA.w / 2, b.y - ARENA.h / 2)).toBeLessThanOrEqual(r + 0.001);
  });

  it("sends bots toward the player", () => {
    let g = newGame(5);
    const d0 = Math.hypot(g.bots[0].x - g.player.x, g.bots[0].y - g.player.y);
    for (let i = 0; i < 30; i++) g = step(g, still, 1 / 60);
    const d1 = Math.hypot(g.bots[0].x - g.player.x, g.bots[0].y - g.player.y);
    expect(d1).toBeLessThan(d0);
  });

  // Balance: a dodger that pushes away from every bot (harder from close ones) and drifts back from the
  // wall should win some rounds but not all. It reacts perfectly every frame, so people will find it harder.
  it("is beatable but not trivial", () => {
    let wins = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let g = newGame(seed);
      while (g.status === "playing") {
        let x = (ARENA.w / 2 - g.player.x) * 0.004;
        let y = (ARENA.h / 2 - g.player.y) * 0.004;
        for (const b of g.bots) {
          if (g.t < b.joins) continue;
          const dx = g.player.x - b.x;
          const dy = g.player.y - b.y;
          const d2 = Math.max(dx * dx + dy * dy, 1);
          x += (dx / d2) * 4000;
          y += (dy / d2) * 4000;
        }
        g = step(g, { x, y }, 1 / 60);
      }
      if (g.status === "won") wins++;
    }
    expect(wins, "even a perfect-reflex dodger rarely wins").toBeGreaterThanOrEqual(15);
    expect(wins, "a dodger wins almost every time").toBeLessThanOrEqual(35);
  });

  it("ends the round: standing still loses, and surviving to the end wins", () => {
    expect(run(2, DURATION + 1).status).toBe("lost");
    let g = newGame(2);
    g = { ...g, bots: [], t: DURATION - 0.01 };
    g = step(g, still, 1 / 30);
    expect(g.status).toBe("won");
  });
});
