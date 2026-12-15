import type { ReactNode } from "react";
import { facts, projectById, type Project } from "../data/facts";
import { Sources } from "../components/Sources";
import { FlapResult, StatNumber } from "../cv/effects";
import { formatMonth, formatRange } from "../cv/dates";
import { GameSlot, hasGame } from "../games";

export interface RoomDef {
  id: string;
  /** "soon" rooms get a mini-game in Phase 3; for now they show the real project. */
  kind: "content" | "soon";
  /** One line for the directory. */
  blurb: string;
  body: () => ReactNode;
}

function ProjectBlock({ project, children }: { project: Project; children?: ReactNode }) {
  const links = [
    ["Live demo", project.links.demo],
    ["Demo video", project.links.video],
    ["Write-up", project.links.writeup],
    ["Code", project.links.repo],
  ].filter((l): l is [string, string] => Boolean(l[1]));
  return (
    <div className="room-project">
      <h3>{project.name}</h3>
      <p>{project.oneLiner}</p>
      {children}
      {links.length > 0 && (
        <p className="room-links">
          {links.map(([label, url]) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              {label} ↗
            </a>
          ))}
        </p>
      )}
      <Sources sources={project.sources} />
    </div>
  );
}

function Soon({ game }: { game: string }) {
  return (
    <p className="room-soon">
      <strong>Coming in the next update:</strong> {game}
    </p>
  );
}

const winFor = (projectId: string) => facts.wins.find((w) => w.project === projectId);

function SoonRoom({ roomId, projectId, game }: { roomId: string; projectId: string; game: string }) {
  const project = projectById(projectId)!;
  const win = winFor(projectId);
  return (
    <>
      {hasGame(roomId) ? <GameSlot roomId={roomId} /> : <Soon game={game} />}
      {win && (
        <p className="room-win">
          <span className="room-win-result">{win.result}</span> {win.event}
        </p>
      )}
      <ProjectBlock project={project} />
    </>
  );
}

export const ROOMS: RoomDef[] = [
  {
    id: "trophy",
    kind: "content",
    blurb: "Wins, placements and the numbers behind them",
    body: () => (
      <>
        <ul className="room-stats">
          {facts.stats.map((s) => (
            <li key={s.id}>
              <StatNumber stat={s} />
              <span>{s.label}</span>
              <Sources sources={s.sources} />
            </li>
          ))}
        </ul>
        <ul className="room-wins">
          {facts.wins.map((w) => (
            <li key={w.id}>
              <div className="room-win-flap">
                <FlapResult text={w.result} />
              </div>
              <h3>{w.event}</h3>
              <p>
                {projectById(w.project)?.name} · {w.detail}
                {w.team.length > 0 && <> · with {w.team.join(", ")}</>}
              </p>
              <Sources sources={w.sources} />
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: "library",
    kind: "content",
    blurb: "Blog posts, and every repo as a book on the shelf",
    body: () => (
      <>
        <h3 className="room-sub">Writing</h3>
        <ul className="room-list">
          {facts.writing.map((w) => (
            <li key={w.id}>
              <a href={w.url} target="_blank" rel="noreferrer">
                {w.title} ↗
              </a>{" "}
              <span className="when">{formatMonth(w.date.slice(0, 7))}</span>
            </li>
          ))}
        </ul>
        <h3 className="room-sub">The shelves</h3>
        <ul className="room-shelf">
          {facts.projects
            .filter((p) => p.links.repo)
            .map((p) => (
              <li key={p.id}>
                <a href={p.links.repo} target="_blank" rel="noreferrer" className="book">
                  <span className="book-title">{p.name}</span>
                  <span className="book-tags">{p.tags.slice(0, 2).join(" · ")}</span>
                </a>
              </li>
            ))}
        </ul>
      </>
    ),
  },
  {
    id: "microscope",
    kind: "content",
    blurb: "Mechanistic interpretability research at Carnegie Mellon",
    body: () => {
      const role = facts.roles.find((r) => r.id === "cmu")!;
      return (
        <>
          <p className="room-lede">
            {role.title}, {role.org} · {formatRange(role.start, role.end)}
          </p>
          <p>{role.summary}</p>
          <p>
            Mechanistic interpretability asks what a trained network is actually computing: which directions in its
            activations stand for which ideas, and which small circuits of neurons and attention heads carry out a
            behaviour. It's the same itch as hand-deriving backprop or pruning a model to 1% of its weights: open
            the box and check.
          </p>
          <Soon game="click the neurons of a tiny network and watch which projects make them fire." />
          <Sources sources={role.sources} />
        </>
      );
    },
  },
  {
    id: "paris",
    kind: "content",
    blurb: "Indo-French AI summer school at aivancity",
    body: () => {
      const role = facts.roles.find((r) => r.id === "aivancity")!;
      return (
        <>
          <p className="room-lede">
            {role.org} · {formatRange(role.start, role.end)}
          </p>
          <p>{role.summary}</p>
          <Sources sources={role.sources} />
        </>
      );
    },
  },
  {
    id: "card-room",
    kind: "soon",
    blurb: "Seven Duce: the poker bot",
    body: () => <SoonRoom roomId="card-room" projectId="pokerbot" game="a hand of Discard Hold'em against the actual trained bot." />,
  },
  {
    id: "zone",
    kind: "soon",
    blurb: "ApexBastion: 2nd of 418 in a bot battle royale",
    body: () => <SoonRoom roomId="zone" projectId="apexbastion" game="survive a shrinking circle while bots hunt you." />,
  },
  {
    id: "pruning",
    kind: "soon",
    blurb: "A network that keeps 1% of its weights",
    body: () => <SoonRoom roomId="pruning" projectId="kd" game="drag a slider from 100% down to 1% of the weights and watch accuracy hold." />,
  },
  {
    id: "satya",
    kind: "soon",
    blurb: "SATYASUTRA: fact-checks that say \"cannot tell\"",
    body: () => <SoonRoom roomId="satya" projectId="satyasutra" game={'type a claim about Russel and get a verdict with sources, or "cannot tell".'} />,
  },
  {
    id: "kahiye",
    kind: "soon",
    blurb: "Kahiye: voice AI that speaks Bhojpuri",
    body: () => <SoonRoom roomId="kahiye" projectId="kahiye" game="a phone call with a Bhojpuri-speaking villager, subtitled live." />,
  },
  {
    id: "olympiad",
    kind: "content",
    blurb: "Maths olympiads, before all this",
    body: () => (
      <>
        <ul className="room-list">
          {facts.honors.map((h) => (
            <li key={h.id}>
              <strong>{h.title}</strong> · {h.issuer} <span className="when">{formatMonth(h.date)}</span>{" "}
              <Sources sources={h.sources} />
            </li>
          ))}
        </ul>
      </>
    ),
  },
];

export function roomById(id: string): RoomDef | undefined {
  return ROOMS.find((r) => r.id === id);
}
