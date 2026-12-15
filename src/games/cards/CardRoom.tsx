import { useCallback, useEffect, useRef, useState } from "react";
import { evaluate, RANKS } from "./core";
import { BotPlayer } from "./agent";
import { Hand, STARTING_STACK, type Move, type Seat } from "./engine";

const SUIT = ["♠", "♥", "♦", "♣"];
const SUIT_NAME = ["spades", "hearts", "diamonds", "clubs"];
const RANK_NAME = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King", "Ace"];
const HAND_NAMES = ["high card", "pair", "two pair", "three of a kind", "straight", "flush", "full house", "four of a kind", "straight flush"];
const BOT_DELAY = 650;

const label = (c: number) => `${RANK_NAME[c >> 2]} of ${SUIT_NAME[c & 3]}`;
const handName = (hole: number[], board: number[]) => HAND_NAMES[Math.floor(evaluate([...hole, ...board]) / (1 << 20))];

function Card({ c, hidden = false, onPick, picked = false }: { c?: number; hidden?: boolean; onPick?: () => void; picked?: boolean }) {
  if (hidden || c === undefined) return <span className="pc pc--back" aria-label="Face-down card" role="img" />;
  const red = (c & 3) === 1 || (c & 3) === 2;
  const face = (
    <>
      <span className="pc-rank">{RANKS[c >> 2] === "T" ? "10" : RANKS[c >> 2]}</span>
      <span className="pc-suit">{SUIT[c & 3]}</span>
    </>
  );
  return onPick ? (
    <button type="button" className={`pc${red ? " pc--red" : ""}${picked ? " is-picked" : ""} pc--pick`} onClick={onPick} aria-label={`Throw away the ${label(c)}`}>
      {face}
    </button>
  ) : (
    <span className={`pc${red ? " pc--red" : ""}`} role="img" aria-label={label(c)}>
      {face}
    </span>
  );
}

/** "You call 4." / "The bot raises to 12." A raise is a bet when nobody has put chips in this street yet. */
function describe(move: Move, you: boolean, toCall: number, betBefore: boolean) {
  const who = you ? "You" : "The bot";
  const verb = (base: string) => (you ? base : base === "raise" ? "raises" : `${base}s`);
  if (move.action === "raise") return `${who} ${verb(betBefore ? "raise" : "bet")} to ${move.amount}.`;
  if (move.action === "call") return `${who} ${verb("call")} ${toCall}.`;
  return `${who} ${verb(move.action)}.`;
}

/** One hand at a time of Discard Hold'em against Russel's trained bot, ported to run in the browser. */
export default function CardRoom() {
  const bot = useRef(new BotPlayer());
  const [hand, setHand] = useState<Hand | null>(null);
  const [, setVersion] = useState(0);
  const [humanSeat, setHumanSeat] = useState<Seat>(0);
  const [log, setLog] = useState<string[]>([]);
  const [session, setSession] = useState({ hands: 0, net: 0 });
  const bump = () => setVersion((v) => v + 1);
  const botSeat = (1 - humanSeat) as Seat;

  const say = (line: string) => setLog((l) => [...l, line]);

  const deal = useCallback(() => {
    const seat: Seat = session.hands % 2 === 0 ? 0 : 1;
    setHumanSeat(seat);
    bot.current.newHand();
    setHand(new Hand(Math.random));
    setLog([seat === 0 ? "You're on the button: you post 1, the bot posts 2. You act first." : "The bot is on the button: it posts 1, you post 2."]);
  }, [session.hands]);

  // The bot's turn.
  useEffect(() => {
    if (!hand || hand.phase !== "betting" || hand.actor !== botSeat) return;
    const id = setTimeout(() => {
      const r = hand.request();
      const move = bot.current.act(hand, botSeat);
      hand.act(move);
      say(describe(move, false, r.toCall, r.myBet + r.oppBet > 0));
      bump();
    }, BOT_DELAY);
    return () => clearTimeout(id);
  });

  // End of a hand: score it and let the bot learn from it.
  const settled = useRef<Hand | null>(null);
  useEffect(() => {
    if (!hand || hand.phase !== "done" || settled.current === hand) return;
    settled.current = hand;
    bot.current.endHand(hand, botSeat);
    const net = hand.result!.nets[humanSeat];
    setSession((s) => ({ hands: s.hands + 1, net: s.net + net }));
    if (hand.result!.kind === "fold") say(hand.result!.folder === humanSeat ? `You fold. The bot takes ${-net}.` : `The bot folds. You take ${net}.`);
    else {
      const you = handName(hand.hole[humanSeat], hand.board);
      const it = handName(hand.hole[botSeat], hand.board);
      say(net > 0 ? `Showdown: your ${you} beats its ${it}. You win ${net}.` : net < 0 ? `Showdown: its ${it} beats your ${you}. You lose ${-net}.` : `Showdown: split pot (${you} each).`);
    }
  });

  const play = (move: Move) => {
    if (!hand) return;
    const r = hand.request();
    hand.act(move);
    say(describe(move, true, r.toCall, r.myBet + r.oppBet > 0));
    bump();
  };

  const throwAway = (card: number) => {
    if (!hand) return;
    const botCard = bot.current.discard(hand, botSeat);
    hand.discard(botSeat, botCard);
    hand.discard(humanSeat, card);
    say(`You throw away the ${label(card)}; the bot throws away the ${label(botCard)}.`);
    bump();
  };

  if (!hand) {
    return (
      <div className="cards cards--intro">
        <p>
          <strong>Discard Hold'em:</strong> you get three cards. After the flop betting, both players throw one away at the same
          time, face up, and play the rest like hold'em. Your opponent is Russel's actual trained bot: its network,
          Monte Carlo equity and discard logic, ported from Python and checked against the original.
        </p>
        <button type="button" className="town-btn town-btn--go" onClick={deal}>
          Deal a hand
        </button>
      </div>
    );
  }

  const req = hand.phase === "betting" ? hand.request() : null;
  const yourTurn = hand.phase === "betting" && hand.actor === humanSeat;
  const showBot = hand.phase === "done" && hand.result?.kind === "showdown";
  const raises = (() => {
    if (!yourTurn || !req || req.minRaise === undefined) return [];
    const sizes = [0.4, 0.8, 1.5].map((f) => Math.round(req.oppBet + f * (req.pot + req.toCall)));
    const amounts = [...new Set([req.minRaise, ...sizes].map((a) => Math.max(req.minRaise!, Math.min(req.maxRaise!, a))))]
      .filter((a) => a < req.maxRaise!)
      .sort((a, b) => a - b);
    return [...amounts, req.maxRaise!];
  })();

  return (
    <div className="cards">
      <div className="cards-session" aria-live="polite">
        Hands {session.hands} · You{" "}
        <strong className={session.net >= 0 ? "is-up" : "is-down"}>
          {session.net >= 0 ? "+" : ""}
          {session.net}
        </strong>{" "}
        chips
      </div>

      <div className="felt">
        <div className="felt-row">
          <span className="felt-who">Bot{hand.discards[botSeat] !== null && hand.hole[botSeat].length === 2 ? " · threw away" : ""}</span>
          <div className="felt-cards">
            {hand.hole[botSeat].map((c) => (
              <Card key={c} c={c} hidden={!showBot} />
            ))}
            {hand.discards[botSeat] !== null && hand.hole[botSeat].length === 2 && (
              <span className="felt-discard">
                <Card c={hand.discards[botSeat]!} />
              </span>
            )}
          </div>
          <span className="felt-stack">{hand.stacks[botSeat]} chips</span>
        </div>

        <div className="felt-board" aria-label="Board">
          {[0, 1, 2, 3, 4].map((i) => (
            <Card key={i} c={hand.boardSeen[i]} hidden={hand.boardSeen[i] === undefined} />
          ))}
          <span className="felt-pot">Pot {hand.pot}</span>
        </div>

        <div className="felt-row">
          <span className="felt-who">You</span>
          <div className="felt-cards">
            {hand.hole[humanSeat].map((c) => (
              <Card key={c} c={c} onPick={hand.phase === "discard" ? () => throwAway(c) : undefined} />
            ))}
            {hand.discards[humanSeat] !== null && hand.hole[humanSeat].length === 2 && (
              <span className="felt-discard">
                <Card c={hand.discards[humanSeat]!} />
              </span>
            )}
          </div>
          <span className="felt-stack">{hand.stacks[humanSeat]} chips</span>
        </div>
      </div>

      <div className="cards-actions">
        {hand.phase === "discard" && <p className="cards-prompt">Tap the card you want to throw away. The bot picks at the same time.</p>}
        {yourTurn && req && (
          <>
            {req.legal.includes("fold") && (
              <button type="button" className="town-btn" onClick={() => play({ action: "fold" })}>
                Fold
              </button>
            )}
            <button type="button" className="town-btn" onClick={() => play({ action: req.legal.includes("check") ? "check" : "call" })}>
              {req.legal.includes("check") ? "Check" : `Call ${req.toCall}`}
            </button>
            {raises.map((amt) => (
              <button key={amt} type="button" className="town-btn" onClick={() => play({ action: "raise", amount: amt })}>
                {amt === req.maxRaise ? `All in (${amt})` : `${req.myBet + req.oppBet > 0 ? "Raise" : "Bet"} to ${amt}`}
              </button>
            ))}
          </>
        )}
        {hand.phase === "betting" && !yourTurn && <p className="cards-prompt">The bot is thinking…</p>}
        {hand.phase === "done" && (
          <button type="button" className="town-btn town-btn--go" onClick={deal}>
            Deal the next hand
          </button>
        )}
      </div>

      <ol className="cards-log" aria-live="polite" aria-label="What happened">
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
      <p className="cards-note">
        Each hand starts at {STARTING_STACK} chips each, blinds 1 and 2, as in the competition. The bot keeps simple
        notes on how you play across hands, like the original.
      </p>
    </div>
  );
}
