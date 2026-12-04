# Portfolio research — Russel Gandhi

Researched 2026-12-05. Sources: GitHub (all 21 public repos + READMEs), blog repo `russel-gandhi.github.io`, full LinkedIn profile (headline, experience, education, honors, skills, all 5 posts, reposts, comments).

---

## 1. Who you are, according to the evidence

**One line:** a 2nd-year DS&AI student at IIIT Bangalore (research intern at CMU) who builds AI systems from first principles and wins hackathons with them, and whose projects care about *honesty* (cite the evidence, say "cannot tell") and *India* (Bhojpuri, Hindi, Kannada, scams, civic issues).

### From LinkedIn
- **Headline:** B.Tech DSAI @ IIIT Bangalore | Research Intern @ CMU | Indo-French AI Summer School @ aivancity Paris | Novo Nordisk GBS Hackathon Winner | IEEE DataPort Hackathon Winner. 832 followers, 500+ connections, Bengaluru.
- **CMU Research Intern (Sep 2026 – now, remote): mechanistic interpretability of LLMs.** How transformers encode information, how features and circuits form, model transparency and reliability. *This is the most distinctive thing on the profile and it isn't on GitHub or the blog yet.*
- **aivancity Paris summer school (May–Jun 2026):** selected as **1 of 15 from 59** applicants. Agentic AI, Graph RAG, LiDAR + digital twins, Région Île-de-France visit, Keyrus visit.
- **Education:** IIIT Bangalore B.Tech AI & DS, 2025–2029. KES College (87.33%). Utpal Shanghvi School.
- **Maths kid:** IMO school rank 1, NSO school rank 1 (twice), **rank 7 in India at the IPM Mega Final**, PiCirql international rank 11, Clash of Mathematics 2nd runner-up. Also MUN High Commendation (Vietnam, IMF), and house captain of Daffodils.
- **Posts (5):** KD/1%-weights write-up (3.8k impressions), CMU internship announcement (5.6k, most popular), ApexBastion 2nd/418, TamperGuard top 10, UrbanPulse 1st. IIIT Bangalore's official account reposted the Buildathon result (teammates also got 4th/418 in Mech Royale and 9th/438 in Blast Radius).
- **Voice in comments:** answers technical questions with citations (pointed a commenter to *Prune Gradually, Adapt Sparsely* on LLaMA-2-7B). Same evidence-first habit as the repos.
- **Empty on LinkedIn:** About section, Projects, Certifications. The Novo Nordisk win has no post.

### Wins and placements
| What | Result | Source |
|---|---|---|
| UrbanPulse AI — traffic congestion forecasting + ECHO what-if framework, explainable AI | **1st place**, IEEE DataPort Hackathon 2026, ₹40,000 | LinkedIn post |
| ApexBastion — Go bot for a 16-player mech battle royale (50 ms/decision, 1 CPU, 512 MB, no internet) | **2nd of 418 teams**, Builders Buildathon (Ohio State) — team "Seven Duce" w/ Bhavya Garg | LinkedIn post |
| AegisX AI — agentic GxP audit co-pilot, findings verified against DB + OPA policy | **Won** Novo Nordisk GBS Hackathon | blog About page, repo |
| TamperGuard / TRACED — tamper detection in live camera feeds | **Top 10** of 157+ teams, India CV Hackathon 2026 (RVCE) | LinkedIn post |

### Projects (GitHub), grouped by the story they tell
**Built from scratch (first principles)**
- `neural-network-from-scratch` — NumPy backprop, hand-derived gradients, *checked against PyTorch autograd*, plus a public **mistakes log**.
- `2d-physics-engine-built-from-scratch` (RoboForge Arena) — NumPy 2D physics engine, robots trained by RL and evolution to fight.
- `budget-constrained-knowledge-distillation` / `sparse-kd-proximal-optimization` — 87.69% on Fashion-MNIST keeping **1% of weights** (2,662), vs 83.07% for prune-after. This is your blog's first post.

**Game AI / agents that compete**
- `Poker_Bot_Synergy` — Discard Hold'em bot: Monte Carlo equity + small NN policy trained in a population "battle royale"; v4 beat v3 14/20. Ships as numpy-only `model.json` weights.
- ApexBastion (above).
- `blast-radius` — RWX track: coverage-based test selection for sqlglot, deeply engineered.

**India-first voice & trust**
- `kahiye` — voice AI that joins teleconsultations, Bhojpuri/Hindi/English, live intake checklist where every value cites its line. LiveKit + Sarvam + Gemini, 85 tests, live demo + 2:48 video.
- `SATYASUTRA` — fact-check + deepfake audit for Indian social media; says **"cannot tell"** instead of guessing; tamper-evident ledger; Call guard (scam calls); Raksha (image-abuse help). 624 tests, live demo, Telegram bot.
- `nivaran-community-hero` — civic issue reporting with native-language voice + Gemini triage.
- `aml-detector` — local-LLM AML pipeline with RBI/FATF/PMLA RAG, Panama Papers backtest.

**Other**
- `Rematch` — procurement agent that *remembers how each supplier negotiates* (Hindsight memory + Band), human approves every email.
- `AutoMix-AI` — AI DJ: Demucs stems, beat/key detection, Camelot wheel, mashups.
- `ipo-ai-engine` — leakage-safe walk-forward ML on Indian IPOs.
- `text-classification-tfidf-bert`, `Finance-Manager-` (C), `Leetcode_Solns` (C++), `engineering-knowledge-graph` (empty README).

### Recurring motifs worth stealing for the design
- **Seven Duce** (7-2 offsite, the worst hand in poker) — your team name. Great brand.
- **Battle royale / arenas** — shows up 3 times (poker population, mech bots, robot combat).
- **"Cannot tell" / cite the evidence** — your engineering ethic.
- **The 1% weight grid** — already on your blog's home page.
- **Mistakes log** — rare and very human.
- **Languages** — Bhojpuri · Hindi · Kannada · English.

- **Looking inside models** — CMU mech-interp work, the pruning research, explainable AI in UrbanPulse. You like opening the black box.
- **Maths olympiads** — puzzles are a natural fit for a game layer.

### Gaps
- LinkedIn has no About, Projects or Certifications; Novo Nordisk win not posted.
- GitHub profile has no bio, no profile README, no website link. `engineering-knowledge-graph` and `Leetcode_Solns` have no README.
- Blog has one post.

---

## 2. What the creative bar looks like (inspiration)

| Site | The idea | Why it matters |
|---|---|---|
| Bruno Simon — [bruno-simon.com](https://bruno-simon.com) | Drive a jeep around a 3D world to find projects. Awwwards Site of the Year 2020. New 2025 version. | The reference everyone knows — which is also the risk: a car-in-a-world is now *expected*. |
| Josh Comeau | Drum machine on the About page, live playgrounds in posts | Small toys > one giant gimmick |
| Lynn Fisher | Redesigns every year | The site itself is a running joke/project |
| Laurent Del Rey (laurent.fyi) | 307 apps/images in one morphing cloud | Data-as-art |
| Mr. Panda's portfolio (andrewwoan) | A 3D room with a story and a cause | Narrative + personality |
| tetradragon.dev | Terminal + 3D viewer + **achievement system** + Pong | Rewards exploration |
| tfish (iamovi) | Portfolio as a bootable fake OS | Familiar metaphor, fully committed |
| JSLegendDev 2D portfolio | Walk a pixel character between rooms | Exactly your "avatar walks you through" baseline |

## 3. Repos that would actually help (verified on GitHub today)

| Repo | ★ | License | Use it for |
|---|---|---|---|
| [kaplayjs/kaplay](https://github.com/kaplayjs/kaplay) | 1.9k | MIT | 2D game engine, tiny API, perfect for a walkable overworld (successor to Kaboom.js) |
| [JSLegendDev/2d-portfolio-kaboom](https://github.com/JSLegendDev/2d-portfolio-kaboom) | 221 | MIT | Working example of a walk-around 2D portfolio (Tiled map + Kaboom) — study, don't clone |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | 41k | MIT | Heavier 2D engine if mini-games get complex |
| [pmndrs/ecctrl](https://github.com/pmndrs/ecctrl) | 825 | MIT | 3D physics character controller for React Three Fiber |
| [pmndrs/react-three-rapier](https://github.com/pmndrs/react-three-rapier) | 2.0k | MIT | Physics for the 3D route |
| [brunosimon/folio-2025](https://github.com/brunosimon/folio-2025) | 2.1k | MIT | Read the source to learn how a top-tier 3D portfolio is structured |
| [andrewwoan/mr-pandas-psychologically-safe-portfolio](https://github.com/andrewwoan/mr-pandas-psychologically-safe-portfolio) | 461 | MIT | 3D room storytelling reference |
| [Kielx/terminal-portfolio](https://github.com/Kielx/terminal-portfolio) | 148 | MIT | Terminal-style easter egg layer |
| [iamovi/tfish](https://github.com/iamovi/tfish) | 6 | MIT | Fake-OS shell reference |
| [michaelkolesidis/character-movement-theejs](https://github.com/michaelkolesidis/character-movement-theejs) | 11 | MIT | Minimal arrow-key character in plain Three.js |

---

## 4. Concepts built from *your* material

The insight: a walking avatar is the **spine**, not the idea. Bruno Simon already owns "walk/drive around a world." What makes yours un-copyable is that **every stop is a playable version of something you actually built.**

### A. "Seven Duce Arena" — recommended
A top-down pixel world (Bengaluru-ish campus). You walk with arrow keys/WASD (tap-to-walk on phone). Each building is a mini-game that *is* a project:

| Building | You play… | Real thing behind it |
|---|---|---|
| **The Card Room** | Heads-up hand of Discard Hold'em vs Russel's bot | Port `model.json` (numpy weights) to JS — the actual trained policy plays you |
| **The Zone** | Survive a shrinking circle for 30 s while bots hunt you | ApexBastion, 2nd/418 |
| **The Pruning Lab** | Drag a slider from 100% → 1% weights; watch a live MNIST-ish classifier degrade (or not) | Your KD/IHT research + blog post |
| **Satya Desk** | Type a claim *about Russel* ("Russel won 1st at IEEE"); the desk verifies with cited links, or says **"cannot tell"** | SATYASUTRA's ethic, applied to your own CV |
| **Kahiye Booth** | An NPC who only speaks Bhojpuri; subtitles translate live | Kahiye |
| **Trophy Hall** | 1st · 2nd/418 · winner · top 10 as physical trophies | Hackathon record |
| **The Microscope** (new, from CMU) | Walk *inside* a tiny transformer that is "Russel's brain". Click a neuron to see which projects make it fire ("builds from scratch", "India", "game AI"). | Your mech-interp research |
| **Olympiad Gate** | A locked door that opens when you solve a maths puzzle — skip button included | IPM rank 7 in India, IMO school rank 1 |
| **Paris Window** | A small Paris rooftop room: digital twins, Graph RAG notes, the 1-of-15 selection | aivancity summer school |
| **The Mistakes Museum** | Framed bugs from your mistakes log | neural-net-from-scratch |
| **Library** | Blog posts as books → links to russel-gandhi.github.io | Blog |

Plus: achievements for finding things, and a big **"Recruiter mode"** button (top corner, always visible) that drops to a fast, clean one-page CV.

### B. "Pruned to 1%"
The whole site starts as a dense, overwhelming wall of everything you've ever done. A global slider prunes it like IHT — at 1% only the essentials survive. Highly original, very nerdy, cheaper to build. Weaker as a "game."

### C. "Fact-check Russel"
A SATYASUTRA-style console is the whole site. Visitors type or speak claims; it returns verdicts with sources (GitHub, LinkedIn, blog). Clever and on-brand, but less playful.

### E. "Forward Pass" (new, from the CMU work)
You are a token. You walk *through a transformer* from embedding to output: each layer is a level, attention heads are portals that pull in related projects, the MLP layers are rooms holding your work, and the output logits spell your next move ("hire me" at 87.69%). Very distinctive for someone doing mech interp, and only you can credibly make it. Harder to keep readable for non-ML visitors.

### D. "RoboForge"
Everything on the page is a physics body from a JS port of your own engine. Knock project cards around with a robot. Fun but less legible.

**My pick: A, with B's slider living inside the Pruning Lab and C living inside the Satya Desk.** That way the arena is the hook, and the two cleverest ideas become rooms rather than whole sites.

## 5. Tech trade-off

| | 2D pixel (Kaplay + React/TS/Vite) | 3D (React Three Fiber + ecctrl + Rapier) |
|---|---|---|
| Wow on first load | Charming | Higher |
| Build time | Weeks | Months to look good |
| Phones / slow laptops | Fine | Often janky |
| Mini-games | Easy | Each one is a project |
| Art needed | Pixel tileset (buy or CC0) | 3D models in Blender |
| Differentiation | Mini-games carry it | Competes with Bruno Simon directly |

**Recommendation: 2D Kaplay.** The creativity is in the mini-games; 3D spends the budget on graphics and invites the Bruno Simon comparison. Can add a 3D room later.

## 6. Must-haves regardless of concept
- Recruiter mode / skip button (most visitors give a site ~30 s).
- Works on phone (touch controls).
- Fast first paint; lazy-load mini-games.
- Every claim links to evidence (on-brand for you).
- Accessible fallback (keyboard + screen-reader readable CV).

## Sources
- [Elementor — best portfolio websites](https://elementor.com/blog/best-portfolio-websites/)
- [Colorlib — developer portfolios 2026](https://colorlib.com/wp/developer-portfolios/)
- [Memorables — portfolio inspiration](https://memorabl.es/inspiration/portfolio-websites)
- [Awwwards — Bruno Simon case study](https://www.awwwards.com/brunos-portfolio-case-study.html)
- [Creative Bloq — 3D car portfolio](https://creativebloq.com/news/3d-car-portfolio)
- [DEV — portfolio as a bootable OS](https://dev.to/iamovi/i-turned-my-portfolio-into-a-bootable-operating-system-windows-portfolio-2h1f)
- [tetradragon.dev write-up](https://thomasfisherse.github.io/2026-02-11-TetraDragonSite)
- [three.js forum — open-world portfolio](https://discourse.threejs.org/t/immersive-open-world-personal-portfolio/76354.md)
- GitHub API for every repo listed above (stars/licenses checked 2026-12-05)
- LinkedIn posts: [ApexBastion](https://www.linkedin.com/feed/update/urn:li:activity:7530383494695239680/), [UrbanPulse](https://www.linkedin.com/feed/update/urn:li:activity:7486686904223162370/), [TamperGuard](https://www.linkedin.com/feed/update/urn:li:activity:7498011700349194240/)
