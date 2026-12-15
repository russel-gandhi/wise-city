# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=1.26"]
# ///
"""Runs Russel's poker bot (Poker_Bot_Synergy) on fixed inputs and saves the outputs, so the TypeScript port in
src/games/cards/ can be checked against the original: same hand scores, same features, same policy.

    uv run tools/cards/fixtures.py      (expects the repo cloned at tools/.kd/poker)
"""

import json
import sys
from itertools import combinations
from pathlib import Path

import numpy as np

SITE = Path(__file__).resolve().parents[2]
REPO = SITE / "tools" / ".kd" / "poker"
sys.path.insert(0, str(REPO))
sys.path.insert(0, str(REPO / "Starter_Kit"))

from pokerbot import agent as A  # noqa: E402
from pokerbot.core import evaluate, iso_key, int_to_card  # noqa: E402
import engine as E  # noqa: E402

rng = np.random.default_rng(2026)
genome = A.genome_from_json(json.loads((REPO / "checkpoints" / "champion_v4.json").read_text())["genome"]
                            if "genome" in json.loads((REPO / "checkpoints" / "champion_v4.json").read_text())
                            else json.loads((REPO / "checkpoints" / "champion_v4.json").read_text()))
out = {}

# 1. Hand scores from the bot's evaluator, and the official engine's ordering of the same hands.
hands = []
for k in (5, 6, 7):
    for _ in range(300):
        hands.append(sorted(rng.choice(52, k, replace=False).tolist()))
scores = [int(evaluate(np.asarray([h]))[0]) for h in hands]
out["hands"] = [{"cards": h, "score": s} for h, s in zip(hands, scores)]
# Pairs of 7-card hands with the engine's verdict (best 5 of 7, any hole cards).
pairs = []
for _ in range(300):
    deck = rng.permutation(52).tolist()
    board, h1, h2 = deck[:5], deck[5:7], deck[7:9]
    s1 = E.best_hand([int_to_card(c) for c in h1], [int_to_card(c) for c in board])
    s2 = E.best_hand([int_to_card(c) for c in h2], [int_to_card(c) for c in board])
    pairs.append({"board": board, "a": h1, "b": h2, "winner": 1 if s1 > s2 else (-1 if s2 > s1 else 0)})
out["showdowns"] = pairs

# 2. Preflop iso keys.
out["iso"] = [{"cards": c, "key": list(iso_key(c))} for c in (sorted(rng.choice(52, 3, replace=False).tolist()) for _ in range(200))]

# 3. Policy forward on random features and masks.
pol = []
for _ in range(200):
    x = rng.normal(0, 0.6, A.N_FEAT)
    x[0] = 1.0
    mask = np.ones(A.N_ACT, dtype=bool)
    if rng.random() < 0.3:
        mask[2:] = False
    if rng.random() < 0.2:
        mask[0] = False
    p, h = A.policy_forward(genome, x, mask)
    pol.append({"x": x.tolist(), "mask": mask.astype(int).tolist(), "p": p.tolist()})
out["policy"] = pol


# 4. Features for constructed requests, with a fixed equity triple standing in for Monte Carlo.
class FixedOracle:
    def __init__(self, eq):
        self.eq = eq

    def pre(self, h):
        return self.eq[0]

    def flop3(self, h, b):
        return self.eq

    def post(self, h, b, d):
        return self.eq

    def keep(self, pair, board, d):
        return self.eq[0]


feats = []
for _ in range(150):
    street = ["preflop", "flop", "turn", "river"][int(rng.integers(4))]
    nb = {"preflop": 0, "flop": 3, "turn": 4, "river": 5}[street]
    deck = rng.permutation(52).tolist()
    hole3, board = deck[:3], deck[3:3 + nb]
    discarded = street in ("turn", "river")
    eq = tuple(float(v) for v in rng.random(3))
    ag = A.PolicyAgent(genome, FixedOracle(eq), rng=np.random.default_rng(0))
    ag.seat_button = bool(rng.integers(2))
    ag.hole = hole3[:2] if discarded else hole3
    if discarded:
        ag.discard_card = hole3[2]
        ag.opp_discard = deck[10]
    # opponent model: a few hands of made-up history
    for _h in range(int(rng.integers(0, 4))):
        ag.opp.update([{"actor": "opp", "street": "preflop", "action": ["call", "raise", "fold"][int(rng.integers(3))]},
                       {"actor": "me", "street": "flop", "action": "raise"},
                       {"actor": "opp", "street": "flop", "action": ["fold", "call"][int(rng.integers(2))]}], ag.seat_button)
    pot = int(rng.integers(3, 300))
    to_call = int(rng.integers(0, 40))
    history = []
    for _e in range(int(rng.integers(0, 5))):
        history.append({"street": ["preflop", "flop", "turn", "river"][int(rng.integers(4))],
                        "actor": ["me", "opp"][int(rng.integers(2))],
                        "action": ["raise", "call", "check"][int(rng.integers(3))],
                        "amount": int(rng.integers(2, 100))})
    req = {"street": street, "board": [int_to_card(c) for c in board], "pot": pot, "to_call": to_call,
           "my_stack": int(rng.integers(0, 200)), "history": history}
    x = ag.features(req)
    feats.append({
        "req": req, "eq": list(eq), "button": ag.seat_button,
        "opp": {"hands": ag.opp.hands, "vpip": ag.opp.vpip, "acts": ag.opp.acts, "raises": ag.opp.raises,
                "faced": ag.opp.faced, "folds": ag.opp.folds},
        "oppDiscard": ag.opp_discard, "x": x.tolist(),
    })
out["features"] = feats

# 5. Discard choice with fixed keep equities per pair.
disc = []
for _ in range(150):
    deck = rng.permutation(52).tolist()
    hole, board = deck[:3], deck[3:6]
    keeps = [float(v) for v in rng.random(3)]

    class KeepOracle:
        def keep(self, pair, b, d, _k=keeps, _h=hole):
            for k, (i, j) in enumerate(A._PAIRS3):
                if {_h[i], _h[j]} == set(pair):
                    return _k[k]
            raise AssertionError

    ag = A.PolicyAgent(genome, KeepOracle())
    msg = ag.discard({"hole_cards": [int_to_card(c) for c in hole], "board": [int_to_card(c) for c in board]})
    disc.append({"hole": hole, "board": board, "keeps": keeps, "discard": msg["card"]})
out["discards"] = disc

# 6. Action sizing for a few requests.
sizing = []
for _ in range(100):
    pot = int(rng.integers(3, 300))
    opp_bet = int(rng.integers(0, 100))
    to_call = int(rng.integers(0, 50))
    mn = int(rng.integers(2, 60))
    mx = mn + int(rng.integers(0, 150))
    req = {"legal_actions": ["fold", "call", "raise"], "pot": pot, "opp_bet": opp_bet, "to_call": to_call,
           "min_raise": mn, "max_raise": mx}
    sizing.append({"req": req, "out": [A.PolicyAgent.action_to_msg(a, req) for a in range(A.N_ACT)]})
out["sizing"] = sizing

dest = SITE / "src" / "games" / "cards" / "fixtures.json"
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(out))
print(f"wrote {dest} ({dest.stat().st_size // 1024} KB)")
