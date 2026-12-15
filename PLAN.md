# Build plan: walkable portfolio town

Status: **draft, waiting for your OK**. Research behind this: [RESEARCH.md](RESEARCH.md).

## Name

**Seven Duce Arena** (decided 2026-12-05).

## Phase 2b: plaques and a walking avatar (planned 2026-12-15, waiting for your OK)

### 1. Voice: dropped
- Remove the narrator audio, the browser-speech fallback, the mute button and the `M` key, plus `useNarrator`, `narrator.json`, `tools/narrate*.py` and the audition files.
- The Kokoro model files (about 200 MB in the gitignored `tools/.models/`) get deleted only if you say so.

### 2. Plaques instead
Every building gets a plaque with three parts:
- **Name**
- **What it is**: one or two sentences, drawn from `facts.json` so it stays accurate.
- **How to play**: game buildings say what you'll do and the controls; content rooms say what's inside.

Where plaques show up:
- **At the door:** walk up to a building and its plaque pops up at the bottom with a "Go in" button. This replaces the plain "Go into X" hint, so you know what a building is before you enter.
- **Inside:** the same plaque sits at the top of the room panel, where the voice caption used to be.
- **In the world:** a small signpost sprite stands next to each door, so the town shows there's something to read.

Data lives in `src/data/plaques.json`. A test fails if any building lacks a plaque or a "how to play" line.

### 3. A character whose legs move

| Option | What it is | Effort | Catch |
|---|---|---|---|
| **A. GBA-era 2D, Ninja Adventure pack (recommended)** | [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) is CC0, top-down 16×16, and every character has a **4-frame walk cycle in all 4 directions**, plus matching village tilesets. The town gets re-skinned in that one style. The engine, map, tests and pathfinding stay. | 1 session | It's a ninja/village theme, not poker. The Card Room and others keep their names on signs. |
| B. 2D avatar that looks like you | The [LPC character generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator): pick hair, skin and clothes to look like Russel, and get walk cycles in 4 directions. | 2 sessions | Mixed licenses (CC-BY-SA / GPL / OGA-BY) mean a credits file. The characters are taller (64 px frames), so the town needs LPC tiles too. |
| C. Real 3D | three.js + React Three Fiber + the `ecctrl` controller, with a CC0 animated character ([KayKit](https://kaylousberg.itch.io/kaykit-character-animations) or [Quaternius](https://quaternius.com/packs/universalanimationlibrary.html)) that has idle, walk and run. | Weeks, a rewrite | Heavy on phones. Back in head-to-head comparison with Bruno Simon. |

On "like FireRed": we can match the *style* (top-down, GBA-era, 4-direction walking) but can't use Pokémon's actual sprites or tiles, because they're Nintendo's copyrighted art. Option A is that style with free art.

## "In this town…" narrator (dropped 2026-12-15, kept for the record)

Each room plays a ~5 second deadpan voice line on first entry, in the format of the Nov 2026 Roblox "huss huss huss" meme: *in this town everybody does X, not me, I do Y*, then a pant. Captions are always shown.

**Rules**
- **Our own lines and our own voice.** We don't use the original clip's audio: it's someone else's recording, and a copied sound clip is the easiest thing on the site to get a takedown for. The format is fair game; the recording isn't.
- **Voice: Kokoro TTS** ([hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache-2.0 weights and code, so commercial and personal use are both fine).
  - **Generated once, offline, then shipped as small audio files.** A script `tools/narrate.py` (run with `uv`) reads `narrator.json` and writes one `.ogg` per line to `public/voice/`. Visitors download a few KB per line instead of a 327 MB model. A browser build (`kokoro-js`) exists, but downloading the model in the browser to speak 11 fixed lines is a bad trade.
  - **Python 3.12 pinned:** kokoro 0.9.4 needs `<3.13`, and your machine has 3.13.9; uv will fetch 3.12 for this one script. Needs `espeak-ng` installed for unusual words.
  - **Voice audition first.** Kokoro grades its own voices. The best male English voices are `am_fenrir`, `am_michael` and `am_puck` (grade C+). `am_adam`, the one rumoured to be in the original clip, is graded F+, so we skip it. I'll render 2 lines in each at 2 speeds and you pick by ear.
  - **Kahiye Booth in Hindi:** Kokoro has Hindi male voices (`hm_omega`, `hm_psi`) but no Bhojpuri. So that line is spoken in Hindi, with the Bhojpuri shown in the caption. That's honest, and fitting for a project about Bhojpuri being left out of speech AI.
  - **The "huss":** try it two ways, Kokoro saying "huss huss huss" and a CC0 breathing sound effect, and keep whichever sounds better.
  - You can still record your own voice later; the files just get replaced.
- **Controls:** off in Recruiter mode; `M` key and a speaker icon toggle it, and the choice is saved. It plays once per room, never on a loop. Browsers block audio until the first click or keypress, so the "Enter arena" button unlocks it.
- **Swappable:** lines live in `src/data/narrator.json`. Memes date fast, so when this one is stale the lines can change without touching code.

**Draft lines** (every number is real and sourced in `facts.json`)

| Room | Line |
|---|---|
| Arena gate | In this town, everybody makes a landing page. Not me. I made a town. *huss huss huss* |
| Card Room | In this town, everybody plays poker for fun. Not me. I evolved three hundred generations of bots to play it for me. *huss huss huss* |
| The Zone | In this town, everybody's bot goes to the party. Mine had fifty milliseconds to decide. Second out of four hundred eighteen. *huss huss huss* |
| Pruning Lab | In this town, everybody's model is huge. Mine kept one percent of its weights. *huss huss huss* |
| Satya Desk | In this town, everybody believes forwarded messages. Not me. I check them. *huss huss huss* |
| Kahiye Booth | In this town, voice AI only speaks English. Mine speaks Bhojpuri. *huss huss huss* |
| Microscope | In this town, everybody uses LLMs. Not me. I open them up and look inside. *huss huss huss* |
| Trophy Hall | In this town, everybody goes to hackathons for the free pizza. Not me. First place. *huss huss huss* |
| Olympiad Gate | In this town, everybody hates maths. I was rank seven in India. *huss huss huss* |
| Paris Window | In this town, everybody applied. Fifteen got picked. *huss huss huss* |

The narrator gets built in Phase 2, with the town.

## Stack and why

| Choice | Why |
|---|---|
| **Vite + React + TypeScript** (npm) | Your frontend stack. React handles the overlays (room panels, Recruiter mode, Satya Desk). |
| **Kaplay 3001.0.19** (stable, MIT) | Small 2D game library for the overworld and mini-games. Its `next` tag (4000 alpha) is not production-ready, so we pin stable. |
| CC0 pixel tileset (e.g. Kenney, license checked before use) | No art bottleneck, no licensing risk. Can be swapped for custom art later. |
| **Vitest** | Tests for the logic that has to be correct: poker evaluator, IHT masks, the Satya matcher. |
| Static hosting (GitHub Pages or Vercel) | No server is needed: every mini-game runs in the browser. |

## React Bits components

Source: [reactbits.dev](https://reactbits.dev) ([DavidHDev/react-bits](https://github.com/DavidHDev/react-bits), about 53k stars).

**License: MIT + Commons Clause.** Using the components in your website is fine, including commercially. What you can't do is sell or redistribute the components themselves (as a kit, pack or port). Keeping them inside your site's repo is use "as part of a website"; we keep the copyright notice in each file.

**How they get in:** each component is fetched from its registry entry (`https://reactbits.dev/r/<Name>-TS-CSS.json`) into `src/components/reactbits/<Name>/`, then read before it's used, because it's copied source, not a package. We use the TypeScript + plain CSS flavour because the project doesn't use Tailwind.

**Weight:** I checked the dependencies of every pick. Most have none; the rest share `motion` or `gsap`. Nothing pulls in three.js. Each effect is lazy-loaded where it's used and switched off for `prefers-reduced-motion`.

| Where | Component | Why it fits |
|---|---|---|
| Arena landing | **Balatro** | Swirling shader background inspired by the poker roguelike. Recoloured to felt green, card red and gold, it's a poker table that's alive. |
| Arena → town | **PixelTransition** | A pixel-dissolve wipe when you press "Enter the arena". |
| Recruiter mode: wins | **SplitFlapText** | "2ND OF 418" flips in like an airport departure board. |
| Recruiter mode: numbers | **CountUp** | 418, 87.69%, ₹40,000 count up when scrolled into view. |
| Recruiter mode: 1st place | **ElectricBorder** | Only on the IEEE win, so it means something. |
| Recruiter mode: projects | **TiltedCard** | Featured projects as playing cards that tilt toward the cursor. |
| Narrator captions | **TextType** | Captions type out in step with the "In this town…" voice. |
| Card Room | **FlipCard** | Dealing and revealing hands. |
| Pruning Lab | **ElasticSlider** | The 100% → 1% weights slider. |
| Satya Desk | **DecryptedText** + **StatusMark** | The verdict unscrambles, then a ✓ / ✗ / "cannot tell" mark. |
| The Zone | **TargetCursor** | Crosshair cursor during the survival game. |
| Kahiye Booth | **VoicePill** | Voice-call UI for the Bhojpuri character. |
| Everywhere (subtle) | **ClickSpark** | Small sparks on click. Off in Recruiter mode. |

Rule of thumb: the arena can be loud, but **Recruiter mode stays fast and calm**. It gets SplitFlapText, CountUp, one ElectricBorder and TiltedCard. No full-screen shaders there: ElectricBorder is a small WebGL canvas around a single card, and it stops drawing when it's off screen. Balatro is lazy-loaded, so Recruiter mode never downloads it.

Added 2026-12-05 (branch `feat/react-bits`): Balatro, SplitFlapText, CountUp, ElectricBorder, TiltedCard. Fetch more with `node tools/add-reactbits.mjs <Name>`.

## One source of truth

`src/data/facts.json` holds every claim (wins, projects, roles, numbers), each with a **source URL**. Three things read it:
1. Recruiter mode (plain CV page)
2. Room content in the game
3. Satya Desk (checks visitors' claims against it, or says "cannot tell")

Update one file and the whole site follows. This also keeps the site honest, which is the same rule your projects follow.

## Phases (each one ends with something deployable)

### Phase 1: Skeleton + Recruiter mode (done 2026-12-05, not yet deployed)
- Scaffold, `facts.json`, Recruiter mode page (fast, accessible, mobile).
- Always-visible "Recruiter mode" button.
- **Done when:** the plain CV works on its own and deploys.

### Phase 2: The town
- Overworld map, avatar, arrow keys/WASD, tap-to-walk on phones, camera follow.
- Buildings with doors that open React panels. Achievements tracker.
- Content-only rooms: **Trophy Hall, Library (blog), Paris Window** (Mistakes Museum removed 2026-12-05 at your request).
- **Done when:** you can walk to every building on desktop and phone.

#### Phase 2 in detail (planned 2026-12-05)

**Architecture**
- `src/town/` holds the Kaplay game, mounted in a `<Town>` React component, lazy-loaded so Recruiter mode never downloads Kaplay.
- **The map is code, not a Tiled file:** an ASCII grid in `src/town/map.ts` (one character per 16px tile, letters for building doors). It's easy to edit and easy to test. A test runs a breadth-first search from the spawn point and fails if any door can't be reached, so a map edit can never wall off a building.
- **Game → React through a tiny event bus:** `enterBuilding(id)` / `leaveBuilding()`. React owns everything with text: the room panels, captions, the mute button and the building directory. Kaplay only draws and moves. Text stays accessible and selectable, and the game code stays small.
- **While a panel is open, the game pauses.** Esc or the close button returns you to the town, standing at the door.

**Controls**
- Arrow keys or WASD to walk, Enter or Space at a door to go in.
- **Tap or click anywhere to walk there** (straight-line steering that stops at walls). That's what phones get.
- A **"Directory" button** lists every building and jumps straight in. It's for keyboard and screen-reader users, and for anyone who doesn't want to walk.

**Town layout** (about 40 × 28 tiles at 16px, drawn at 3× scale, camera follows)

```
            [Olympiad Gate]
  [Library]   [Microscope]   [Paris Window]
  [Trophy Hall]   ( 7♣2♦ plaza )   [Card Room]
  [Satya Desk]  [The Zone]
     [Kahiye Booth]   [Pruning Lab]
                 [ spawn / arena gate ]
```

**What each building does in Phase 2**
- **Real content now:** Trophy Hall (wins and stats, from `facts.json`), Library (blog posts plus the repos as "books"), Paris Window (aivancity, 1 of 15 from 59), and the Microscope as a text room about your CMU work. Its interactive neuron view is Phase 3.
- **Phase 3 buildings** (Card Room, The Zone, Pruning Lab, Satya Desk, Kahiye Booth, Olympiad Gate) open to an "Opening soon" panel with the real project summary and links, so no door is ever a dead end.

**Narrator**
- `src/data/narrator.json`: one line per building, plus the arena gate.
- On first entry: plays `public/voice/<id>.ogg`, with captions typed out by React Bits **TextType**. Once per building per visit.
- Mute: `M` key plus a speaker button, saved in `localStorage`. Off in Recruiter mode.
- Until the Kokoro files exist, the browser's built-in speech stands in, so the feature works from day one.

**Kokoro voice** (`tools/narrate.py`, run with `uv`)
- Uses **kokoro-onnx** (MIT) instead of the PyTorch package. No PyTorch, no system espeak install (it bundles its own), and it runs on your Python 3.13. Earlier I said the PyTorch version needs Python 3.12 plus an espeak-ng installer; this avoids both.
- The model files live in `tools/.models/`, which is gitignored. Only the generated `.ogg` files (a few KB each) are committed.
- **Audition first:** 2 lines × `am_fenrir` / `am_michael` / `am_puck` × 2 speeds go to `tools/audition/`. You listen and pick, and then all lines get generated.

**Art**
- Kenney **Tiny Town** (tiles and buildings) and **Tiny Dungeon** (characters), both CC0 at 16×16. A credit line goes in the footer anyway.
- Signs and building names are drawn in the Silkscreen font, so the whole thing reads as one style.

**Downloads this phase needs** (all to this project, none run as programs)

| File | From | Size | License |
|---|---|---|---|
| `kenney_tiny-town.zip` | opengameart.org | 178 KB | CC0 |
| `kenney_tinydungeon.zip` | opengameart.org | 96 KB | CC0 |
| `kokoro-v1.0.fp16.onnx` | github.com/thewh1teagle/kokoro-onnx releases | 169 MB | Apache-2.0 weights |
| `voices-v1.0.bin` | same release | 26 MB | Apache-2.0 |
| Python packages `kokoro-onnx`, `soundfile` (via uv) | PyPI | ~40 MB with onnxruntime | MIT / BSD |

**Order of work** (on branch `feat/town`)
1. Map, movement, camera, doors, panels (placeholder art first, so the feel can be judged early)
2. Swap in the Kenney art
3. Content rooms
4. Narrator with the browser-speech placeholder
5. Kokoro audition, then your pick, then the real voice files
6. Directory, achievements, phone pass, tests, build

**Tests**
- Map: every door is reachable from spawn, and every building id in the map exists in `narrator.json` and the room registry.
- Narrator: every line stays short, at most 18 words before the "huss" (about 6 seconds at a deadpan pace). Some draft lines run over, for example the Card Room's 22 words, so those get trimmed.
- Movement maths (steering toward a tapped point, wall stops) as plain functions with unit tests.
- Room panels render with source links.

### Phase 3 in detail: make every booth playable (planned 2026-12-15, waiting for your OK)

**Shared rules**
- Each game lives in `src/games/<id>/` and loads only when you open that building. The game sits at the top of the room; the project write-up and links stay underneath.
- **No second Kaplay.** Starting it twice breaks it (the black-sign bug), so the games use plain React plus a 2D canvas where needed.
- Every game works with keyboard, mouse and touch, and has a plain-text result for screen readers.
- When a game ships, its plaque's "Coming soon" becomes the real how-to-play. The honesty test flips: a plaque may only say "How to play" for a game that exists.

**The games, smallest first**

| # | Building | The game | Real thing behind it | Size |
|---|---|---|---|---|
| 1 | **Satya Desk** | Type a claim about Russel ("won 1st at the Buildathon"). The desk answers **Supported** (with the source), **Contradicted** (with the real figure, e.g. "2nd of 418", and the source) or **Cannot tell**. Example claims as one-tap chips. | `facts.json`, matched deterministically: no LLM, no key, works offline. A test table of 20+ claims pins every verdict. | S |
| 2 | **Olympiad Gate** | Three short maths puzzles of rising difficulty, written for this site and checked by tests. Hints, a skip button, and the gate "opens" on solve. | Your IPM rank 7, IMO school rank 1 | S |
| 3 | **Kahiye Booth** | Replay of Kahiye's **own** scripted sample consultation (`backend/src/kahiye/sample.json` in your repo): Sunita Devi speaks Bhojpuri, Dr Rao English, Asha Hindi. You pick the subtitle language, and the intake checklist fills in as the call goes, each value citing its line. | The real demo data your team wrote, so I invent no Bhojpuri. Credit and link to the repo. | S–M |
| 4 | **Microscope** | A small network on screen: inputs are your projects, hidden "neurons" are themes (builds from scratch, game AI, India-first, trust & evidence, agents). Click a neuron to light up the projects that make it fire. Labelled honestly as a toy with hand-set weights, not a trained model. | Mech-interp framing, `facts.json` tags | S–M |
| 5 | **The Zone** | 30-second survival on a 2D canvas: the safe circle shrinks, chaser bots close in, and you dodge with arrows, WASD or a touch joystick. Score = seconds survived, best time saved. Bot logic borrows ApexBastion's ideas (predictive chase, zone pressure), written from scratch. | ApexBastion, 2nd of 418 | M |
| 6 | **Card Room** | One hand of **Discard Hold'em** (3 hole cards, discard one after the flop) against **your actual trained bot**: the v4 champion weights (`champion_v4.json`, 16 KB) and preflop table, ported to TypeScript. Fold, call, raise or all-in, then pick your discard. | `pokerbot/agent.py` + `core.py`, rules from `Starter_Kit/engine.py`. A **parity test** runs your Python on fixed hands (uv, NumPy only) and checks the TypeScript evaluator, features and network give the same outputs. | L |
| 7 | **Pruning Lab** | Slide from 100% down to 1% of the weights: a weight grid empties and accuracy updates. | Needs a decision, see below. | M |

**Decision needed for the Pruning Lab.** Your KD repo has the run logs but **no saved model weights**. Two options:
- **(a) Live model (recommended):** retrain once on your laptop with the repo's own code, about 10 minutes on your RTX 3050. That needs PyTorch (about 2.5 GB with CUDA) and Fashion-MNIST (about 30 MB). I'd export the sparse students at 100/20/5/2/1% plus 300 test images (about 0.5 MB total), so the browser classifies real images live as you slide. Labelled "retrained with the same recipe"; your published numbers stay alongside.
- **(b) No retraining:** the slider plots the **real accuracy curves from your run logs** (IHT vs one-shot pruning), with an animated weight grid. Honest and light, but no live classification.

**Order:** 1 → 2 → 3 → 4 → 5 → 6 → 7, each committed on its own with its tests. Card Room is the biggest; if it fights back, every other booth still ships.

### Phase 3: Mini-games, in order of payoff vs effort (original sketch)
1. **Pruning Lab.** A slider from 100% down to 1% of the weights, with real accuracy numbers. I'd export your actual student weights at each budget from the KD repo (Python, run once with uv) and classify sample Fashion-MNIST images live in the browser.
2. **Seven Duce Card Room.** Discard Hold'em against your real bot. I checked: its policy is a 30→16→6 network plus a linear skip, about 600 weights, so a JS port is small. The hand evaluator and Monte Carlo equity get ported too, with a parity test against the Python on fixed hands.
3. **Satya Desk.** Claim in, then a verdict with sources or "cannot tell". Deterministic matching against `facts.json` in v1, so no API key and no cost. An LLM can be added later.
4. **The Zone.** A 30-second shrinking-circle survival game against simple chaser bots.
5. **The Microscope.** A small "Russel's brain" network: click a neuron to see which projects make it fire.
6. **Kahiye Booth.** A character who speaks Bhojpuri, with subtitles. The lines are written in advance, so no live speech AI is needed.
7. **Olympiad Gate.** A maths puzzle with a skip button.

### Phase 4: Polish + launch
- Sound (with mute), loading screen, performance pass, Lighthouse check, meta and social preview image.
- Link it from GitHub, LinkedIn and the blog.

## How I'll check the work
- Vitest for the logic (poker parity with Python, sparse model accuracy matches your reported numbers, Satya matcher cases).
- Run it in the browser pane each phase: desktop and phone sizes, keyboard and touch.
- `npm run build` must pass before anything is called done.

## Open decisions (need you)
1. ~~Name~~ Seven Duce Arena.
2. ~~Narrator voice~~ Kokoro TTS, picked by ear in a voice audition (first step of Phase 2).
3. **Where it lives:**
   - **(a, recommended)** It becomes `russel-gandhi.github.io` and the blog moves to `/writing`. One domain, and the town's Library links to the posts.
   - (b) A separate repo at `russel-gandhi.github.io/portfolio`. Simpler, but you end up with two homepages.
   - (c) A custom domain.
4. **Art:** CC0 pixel pack now, or do you want a custom look (your own avatar sprite)?
