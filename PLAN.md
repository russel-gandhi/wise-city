# Build plan: walkable portfolio town

Status: **draft, waiting for your OK**. Research behind this: [RESEARCH.md](RESEARCH.md).

## Name

**Seven Duce Arena** (decided 2026-12-05).

## "In this town…" narrator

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
| Mistakes Museum | In this town, everybody hides their bugs. Not me. I framed them. *huss huss huss* |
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
| Mistakes Museum | **StickerPeel** | Peel back a framed bug to read how it was fixed. |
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
- Content-only rooms: **Trophy Hall, Library (blog), Paris Window, Mistakes Museum**.
- **Done when:** you can walk to every building on desktop and phone.

### Phase 3: Mini-games, in order of payoff vs effort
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
