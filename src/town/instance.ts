import { startTown, type TownCallbacks, type TownHandle } from "./game";

/**
 * One game engine per page, kept alive for the page's lifetime.
 *
 * Starting Kaplay a second time in the same page (leave the town for the CV, then come back) breaks its
 * text and textures: building signs render as black boxes. So the town starts once; leaving it pauses the
 * engine and unhooks its canvas, and coming back re-attaches the same canvas.
 */
interface Instance {
  canvas: HTMLCanvasElement;
  handle: TownHandle;
  /** Forwards game events to whichever Town component is mounted right now. */
  relay: TownCallbacks;
}

const NOOP: TownCallbacks = { onNear() {}, onEnter() {} };
let instance: Instance | null = null;
let listener: TownCallbacks = NOOP;

export function acquireTown(host: HTMLElement, callbacks: TownCallbacks): Instance {
  listener = callbacks;
  if (!instance) {
    const canvas = document.createElement("canvas");
    canvas.className = "town-canvas";
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "The town. Use arrow keys or WASD to walk, or tap where you want to go. The Directory button lists every building.",
    );
    // Kaplay sizes itself from the canvas's parent, so attach before starting.
    host.appendChild(canvas);
    const relay: TownCallbacks = {
      onNear: (id) => listener.onNear(id),
      onEnter: (id) => listener.onEnter(id),
    };
    instance = { canvas, handle: startTown(canvas, relay), relay };
  } else {
    host.appendChild(instance.canvas);
  }
  instance.handle.setPaused(false);
  return instance;
}

export function releaseTown() {
  if (!instance) return;
  listener = NOOP;
  instance.handle.setPaused(true);
  instance.canvas.remove();
}
