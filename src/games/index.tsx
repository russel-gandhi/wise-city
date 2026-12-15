import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";

/** Booth games, by room id. Each loads only when its building is opened. */
const GAMES: Record<string, () => Promise<{ default: ComponentType }>> = {
  satya: () => import("./satya/SatyaDesk"),
  kahiye: () => import("./kahiye/KahiyeBooth"),
  microscope: () => import("./microscope/Microscope"),
  zone: () => import("./zone/Zone"),
  pruning: () => import("./pruning/PruningLab"),
  "card-room": () => import("./cards/CardRoom"),
};

export const hasGame = (roomId: string) => roomId in GAMES;

const loaded: Record<string, LazyExoticComponent<ComponentType>> = {};

export function GameSlot({ roomId }: { roomId: string }) {
  const load = GAMES[roomId];
  if (!load) return null;
  const Game = (loaded[roomId] ??= lazy(load));
  return (
    <section className="game" aria-label="Game">
      <Suspense fallback={<p className="game-loading">Setting up the booth…</p>}>
        <Game />
      </Suspense>
    </section>
  );
}
