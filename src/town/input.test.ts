import { afterEach, describe, expect, it } from "vitest";
import { attachHeldKeys, HeldKeys } from "./input";

const press = (key: string, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
const release = (key: string, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));

let detach = () => {};
afterEach(() => detach());

describe("held keys", () => {
  it("tracks keys held anywhere on the page, not just on the canvas", () => {
    const keys = new HeldKeys();
    detach = attachHeldKeys(keys);
    const button = document.createElement("button");
    document.body.appendChild(button);
    press("ArrowUp");
    expect(keys.has("arrowup")).toBe(true);
    // The release lands on whatever has focus (the room's close button), and must still count.
    release("ArrowUp", button);
    expect(keys.has("arrowup")).toBe(false);
    button.remove();
  });

  // The Esc bug: walk into a door holding ↑, the room opens and focus moves, ↑ is released elsewhere.
  // When the room closes, ↑ must not still count as held, or the player walks straight back in.
  it("forgets held keys when a room opens, so closing it doesn't walk you back in", () => {
    const keys = new HeldKeys();
    detach = attachHeldKeys(keys);
    press("ArrowUp");
    keys.clear(); // the game freezes when a room opens
    expect(keys.has("arrowup", "w")).toBe(false);
  });

  it("forgets held keys when the window loses focus", () => {
    const keys = new HeldKeys();
    detach = attachHeldKeys(keys);
    press("d");
    window.dispatchEvent(new Event("blur"));
    expect(keys.has("d")).toBe(false);
  });

  it("ignores keys typed into text fields", () => {
    const keys = new HeldKeys();
    detach = attachHeldKeys(keys);
    const input = document.createElement("input");
    document.body.appendChild(input);
    press("w", input);
    expect(keys.has("w")).toBe(false);
    input.remove();
  });
});
