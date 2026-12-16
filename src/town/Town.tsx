import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { BUILDINGS, buildingById } from "./map";
import type { TownHandle } from "./game";
import { acquireTown, releaseTown } from "./instance";
import { Plaque } from "./Plaque";
import { useVisited } from "./useVisited";
import { MAX_STARS, wantedStars } from "./wanted";
import { roomById, ROOMS } from "../rooms/rooms";
import { hrefFor } from "../useMode";

const go = (hash: string) => {
  if (window.location.hash !== hash) window.location.hash = hash;
};

/** Keeps Tab inside an open dialog. */
function trapTab(e: ReactKeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const focusable = e.currentTarget.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

export default function Town({ room }: { room?: string }) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const game = useRef<TownHandle | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dirFirstRef = useRef<HTMLButtonElement>(null);
  const lastRoom = useRef<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [dirOpen, setDirOpen] = useState(false);
  const { visited, mark } = useVisited();

  const openRoom = useCallback((id: string) => go(`#/town/${id}`), []);
  const closeRoom = useCallback(() => go(hrefFor.town), []);

  useEffect(() => {
    const host = canvasRef.current;
    if (!host) return;
    // One engine per page: starting Kaplay twice breaks its text, so it's reused across visits.
    const { handle } = acquireTown(host, { onNear: setNear, onEnter: openRoom });
    game.current = handle;
    return () => {
      releaseTown();
      game.current = null;
    };
  }, [openRoom]);

  // The URL decides which room is open, so links and the back button work.
  const current = room && roomById(room) ? room : null;
  useEffect(() => {
    const g = game.current;
    if (current) {
      g?.setFrozen(true);
      g?.placeAt(current);
      lastRoom.current = current;
      mark(current);
      closeRef.current?.focus();
    } else {
      g?.setFrozen(dirOpen);
      // Leaving a room puts you back outside its door.
      if (lastRoom.current) {
        g?.placeAt(lastRoom.current);
        lastRoom.current = null;
      }
    }
  }, [current, dirOpen, mark]);

  useEffect(() => {
    if (dirOpen) dirFirstRef.current?.focus();
  }, [dirOpen]);

  // Esc closes whatever is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (dirOpen) setDirOpen(false);
      else if (current) closeRoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, dirOpen, closeRoom]);

  const def = current ? roomById(current) : undefined;
  const building = current ? buildingById(current) : undefined;
  const nearBuilding = near ? buildingById(near) : undefined;

  return (
    <main id="main" className="town">
      <h1 className="sr-only">Wise City: a town you can walk around</h1>
      <div ref={canvasRef} className="town-stage" />

      <div className="town-hud town-hud--top">
        <span className="town-brand">Wise City</span>
        <WantedMeter seen={BUILDINGS.filter((b) => visited.has(b.id)).length} total={BUILDINGS.length} />
      </div>

      <div className="town-hud town-hud--bottom">
        <button type="button" className="town-btn" onClick={() => setDirOpen(true)}>
          Directory
        </button>
      </div>

      {/* Walk up to a door and its plaque says what the building is and how to play, before you go in. */}
      {nearBuilding && !current && !dirOpen && (
        <aside className="door-plaque" aria-live="polite" aria-label={`${nearBuilding.name} plaque`}>
          <Plaque id={nearBuilding.id} name={nearBuilding.name} compact />
          <button type="button" className="town-btn town-btn--go" onClick={() => game.current?.enterNearby()}>
            Go in <span className="town-key">Enter</span>
          </button>
        </aside>
      )}

      {def && building && (
        <div className="room-backdrop" onClick={closeRoom}>
          <section
            className="room"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={trapTab}
          >
            <header className="room-head">
              <h2 id="room-title">{building.name}</h2>
              <button ref={closeRef} type="button" className="room-close" onClick={closeRoom}>
                Back to town <span className="town-key">Esc</span>
              </button>
            </header>
            <div className="room-plaque">
              <Plaque id={building.id} />
            </div>
            <div className="room-body">{def.body()}</div>
          </section>
        </div>
      )}

      {dirOpen && (
        <div className="room-backdrop" onClick={() => setDirOpen(false)}>
          <section
            className="room room--dir"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dir-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={trapTab}
          >
            <header className="room-head">
              <h2 id="dir-title">Directory</h2>
              <button type="button" className="room-close" onClick={() => setDirOpen(false)}>
                Close <span className="town-key">Esc</span>
              </button>
            </header>
            <ul className="dir-list">
              {BUILDINGS.map((b, i) => {
                const r = ROOMS.find((x) => x.id === b.id);
                return (
                  <li key={b.id}>
                    <button
                      ref={i === 0 ? dirFirstRef : undefined}
                      type="button"
                      className="dir-item"
                      onClick={() => {
                        setDirOpen(false);
                        openRoom(b.id);
                      }}
                    >
                      <span className="dir-name">
                        {b.name}
                        {visited.has(b.id) && <span className="dir-seen"> · visited</span>}
                      </span>
                      <span className="dir-blurb">{r?.blurb}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      <p className="town-credit">
        Pixel art:{" "}
        <a href="https://pixel-boy.itch.io/ninja-adventure-asset-pack" target="_blank" rel="noreferrer">
          Ninja Adventure
        </a>{" "}
        by Pixel-Boy &amp; AAA · <a href="https://kenney.nl" target="_blank" rel="noreferrer">Kenney</a> (both CC0)
      </p>
    </main>
  );
}

/** GTA-style wanted level: fills as you visit buildings, with the plain count beside it. */
function WantedMeter({ seen, total }: { seen: number; total: number }) {
  const stars = wantedStars(seen, total);
  return (
    <span className="town-visited town-wanted" role="status" aria-label={`Wanted level ${stars} of ${MAX_STARS}: ${seen} of ${total} buildings visited`}>
      <span aria-hidden="true">
        Wanted{" "}
        {Array.from({ length: MAX_STARS }, (_, i) => (
          <span key={i} className={i < stars ? "star star--on" : "star"}>
            {i < stars ? "★" : "☆"}
          </span>
        ))}{" "}
        <span className="town-wanted-count">
          {seen}/{total}
        </span>
      </span>
    </span>
  );
}
