// Each deploy renames the code chunks and deletes the old ones, while GitHub Pages lets browsers keep the page for
// ten minutes. A page from before the deploy then asks for chunks that are gone. Vite reports that as a
// cancellable `vite:preloadError`; the fix is to reload once to get the new page. A second failure within a minute
// is left to surface, so a real outage can't cause a reload loop.
const KEY = "wise.chunkReloadAt";
const ONCE_PER_MS = 60_000;

type Store = Pick<Storage, "getItem" | "setItem">;

/** Returns true when it reloaded. */
export function handleStaleChunk(event: Event, store: Store | null, reload: () => void, now = Date.now()): boolean {
  if (!store) return false;
  try {
    if (now - Number(store.getItem(KEY) ?? 0) < ONCE_PER_MS) return false;
    store.setItem(KEY, String(now));
  } catch {
    return false; // storage blocked: don't risk a loop
  }
  event.preventDefault();
  reload();
  return true;
}

export function installStaleChunkReload(win: Window = window) {
  let store: Store | null = null;
  try {
    store = win.sessionStorage;
  } catch {
    store = null;
  }
  win.addEventListener("vite:preloadError", (e) => handleStaleChunk(e, store, () => win.location.reload()));
}
