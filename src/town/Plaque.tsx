import plaques from "../data/plaques.json";
import { roomById } from "../rooms/rooms";

export interface PlaqueText {
  what: string;
  play: string;
}

export function plaqueFor(id: string): PlaqueText | undefined {
  return (plaques as Record<string, PlaqueText>)[id];
}

/** What a building is and how to play it. Shown at the door, and again at the top of the room. */
export function Plaque({ id, name, compact = false }: { id: string; name?: string; compact?: boolean }) {
  const p = plaqueFor(id);
  if (!p) return null;
  const game = roomById(id)?.kind === "game";
  return (
    <div className={`plaque${compact ? " plaque--compact" : ""}`}>
      {name && <p className="plaque-name">{name}</p>}
      <p className="plaque-what">{p.what}</p>
      <p className="plaque-play">
        <span className="plaque-label">{game ? "How to play" : "Inside"}</span> {p.play}
      </p>
    </div>
  );
}
