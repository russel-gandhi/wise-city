import { useCallback, useEffect, useRef, useState } from "react";
import { ARENA, CENTER, DURATION, newGame, RADII, step, zoneRadius, type Game, type Input } from "./sim";

const BEST_KEY = "wise.zone.best";
const KEYS: Record<string, [number, number]> = {
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
};

function draw(ctx: CanvasRenderingContext2D, g: Game, scale: number) {
  const { w, h } = ARENA;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = "#08241a";
  ctx.fillRect(0, 0, w, h);
  const r = zoneRadius(g.t, g.cfg.rEnd);
  ctx.fillStyle = "#1d5c43";
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#e9c46a";
  ctx.stroke();

  for (const b of g.bots) {
    const waiting = g.t < b.joins;
    ctx.globalAlpha = waiting ? 0.25 : b.stun > 0 ? 0.5 : 1;
    ctx.fillStyle = "#d62839";
    ctx.beginPath();
    ctx.arc(b.x, b.y, RADII.bot, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const blink = g.invulnerable > 0 && Math.floor(g.invulnerable * 10) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = "#f4efe6";
  ctx.beginPath();
  ctx.arc(g.player.x, g.player.y, RADII.player, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#14110f";
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Survive 30 seconds in a shrinking circle while bots hunt you. */
export default function Zone() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const game = useRef<Game>(newGame(1));
  const keys = useRef(new Set<string>());
  const pointer = useRef<Input | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "won" | "lost">("ready");
  const [hud, setHud] = useState({ t: 0, hp: 100 });
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) ?? 0));

  const scaleOf = () => (canvasRef.current ? canvasRef.current.width / ARENA.w : 1);

  // Size the canvas to its box (crisp on high-DPI screens).
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(wrap.clientWidth * dpr);
      canvas.height = Math.round((wrap.clientWidth * dpr * ARENA.h) / ARENA.w);
      const ctx = canvas.getContext("2d");
      if (ctx) draw(ctx, game.current, scaleOf());
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Keyboard, only while a round is running, so the arrow keys still scroll the page otherwise.
  useEffect(() => {
    if (phase !== "playing") return;
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in KEYS) {
        e.preventDefault();
        keys.current.add(k);
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      keys.current.clear();
    };
  }, [phase]);

  // The game loop.
  useEffect(() => {
    if (phase !== "playing") return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      let x = 0;
      let y = 0;
      for (const k of keys.current) {
        x += KEYS[k][0];
        y += KEYS[k][1];
      }
      const input = x || y ? { x, y } : (pointer.current ?? { x: 0, y: 0 });
      game.current = step(game.current, input, dt);
      draw(ctx, game.current, scaleOf());
      if (now - lastHud > 100) {
        lastHud = now;
        setHud({ t: game.current.t, hp: game.current.hp });
      }
      if (game.current.status !== "playing") {
        setHud({ t: game.current.t, hp: game.current.hp });
        setPhase(game.current.status);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // Save the best time when a round ends.
  useEffect(() => {
    if (phase === "won" || phase === "lost") {
      const t = Math.floor(game.current.t * 10) / 10;
      if (t > best) {
        setBest(t);
        localStorage.setItem(BEST_KEY, String(t));
      }
    }
  }, [phase, best]);

  const start = useCallback(() => {
    game.current = newGame(Date.now() & 0xffff);
    pointer.current = null;
    setHud({ t: 0, hp: 100 });
    setPhase("playing");
    canvasRef.current?.focus();
  }, []);

  // Touch and mouse: hold and the player runs toward your finger.
  const steer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== "playing" || !(e.buttons & 1 || e.pointerType === "touch")) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * ARENA.w;
    const py = ((e.clientY - r.top) / r.height) * ARENA.h;
    const dx = px - game.current.player.x;
    const dy = py - game.current.player.y;
    pointer.current = Math.hypot(dx, dy) < 6 ? { x: 0, y: 0 } : { x: dx, y: dy };
  };

  const left = Math.max(0, DURATION - hud.t);
  return (
    <div className="zone">
      <div className="zone-hud" aria-live="off">
        <span>
          Time left <strong>{left.toFixed(1)}s</strong>
        </span>
        <span className="zone-hp" aria-label={`Health ${Math.round(hud.hp)} of 100`}>
          <span style={{ width: `${hud.hp}%` }} />
        </span>
        <span>
          Best <strong>{best ? `${best.toFixed(1)}s` : "–"}</strong>
        </span>
      </div>
      <div className="zone-stage" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="zone-canvas"
          tabIndex={0}
          aria-label="The Zone arena. Use arrow keys or WASD to move, or hold and drag."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            steer(e);
          }}
          onPointerMove={steer}
          onPointerUp={() => (pointer.current = null)}
          onPointerCancel={() => (pointer.current = null)}
        />
        {phase !== "playing" && (
          <div className="zone-overlay">
            {phase === "ready" && <p>Survive 30 seconds. The circle shrinks; the red bots aim where you're going.</p>}
            {phase === "won" && <p className="zone-result">You survived the zone.</p>}
            {phase === "lost" && <p className="zone-result">Caught at {hud.t.toFixed(1)}s.</p>}
            <button type="button" className="town-btn town-btn--go" onClick={start}>
              {phase === "ready" ? "Start" : "Try again"}
            </button>
            <p className="zone-help">Arrow keys or WASD · on a phone, hold and drag</p>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {phase === "won" ? "You survived 30 seconds." : phase === "lost" ? `Caught after ${hud.t.toFixed(1)} seconds.` : ""}
      </p>
    </div>
  );
}
