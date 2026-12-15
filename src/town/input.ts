/**
 * Which movement keys are held right now, tracked on the whole window.
 *
 * Kaplay only hears key events while its canvas has focus. When a room opens, focus moves to the room's
 * close button, so the release of a key you walked in with never reaches Kaplay: it keeps thinking the
 * key is held, and walks you straight back through the door the moment the room closes.
 */
export class HeldKeys {
  private held = new Set<string>();

  down(key: string) {
    this.held.add(key.toLowerCase());
  }

  up(key: string) {
    this.held.delete(key.toLowerCase());
  }

  clear() {
    this.held.clear();
  }

  has(...keys: string[]) {
    return keys.some((k) => this.held.has(k.toLowerCase()));
  }
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");

/** Wires a HeldKeys to window events. Returns a function that removes the listeners. */
export function attachHeldKeys(keys: HeldKeys, target: Window = window): () => void {
  const onDown = (e: KeyboardEvent) => {
    if (!isTyping(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) keys.down(e.key);
  };
  const onUp = (e: KeyboardEvent) => keys.up(e.key);
  const onBlur = () => keys.clear();
  target.addEventListener("keydown", onDown);
  target.addEventListener("keyup", onUp);
  target.addEventListener("blur", onBlur);
  return () => {
    target.removeEventListener("keydown", onDown);
    target.removeEventListener("keyup", onUp);
    target.removeEventListener("blur", onBlur);
  };
}
