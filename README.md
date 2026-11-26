# Gate Rush

A fast, simple Three.js browser arcade game. Steer a ship through neon gates, chain combos, grab crystals, dodge blockers.

**Live:** https://nathanoyewole.github.io/gate-rush/

## Run

```bash
cd /data/workspace/gate-rush
/data/home/.bun/bin/bun install
/data/home/.bun/bin/bun run dev
```

Open the URL Vite prints. Default: `http://localhost:5173`.

Build static site into `docs/` for GitHub Pages:

```bash
/data/home/.bun/bin/bun run build
```

GitHub Pages serves `docs/` on `main` at `https://nathanoyewole.github.io/gate-rush/`.

## Seed Codes / Duels

- Every run has a full 8-character hex seed code.
- Paste a code on the menu and press **DUEL RUN** to replay the exact same course.
- Sharing a score copies a `?seed=XXXXXXXX` link with the course baked in.
- Duel runs keep the same seed on restart.
- Leaderboard entries store the seed and can be filtered by it.

## Daily Challenge

- Daily runs use one deterministic seed per UTC day.
- Same seed means same gate, crystal and blocker sequence for everyone that day.
- Daily board is separate from the all-time board.
- Board tabs: `DAILY` and `ALL-TIME`.
- Share text includes the daily date and seed.
- Previous best is still imported once into the all-time board.

## Leaderboard

- Top 10 scores are saved in this browser via `localStorage`.
- Open with the **LEADERBOARD** button on the menu, **BOARD** on game over, or `L`.
- Qualifying runs can be saved with a tag up to 8 characters. Daily runs save to both daily and all-time boards when eligible.
- The latest saved entry is highlighted.
- Board rows show the seed used.
- `FILTER BY SEED CODE` narrows the board to a specific course.
- Scores stay local. There is no global server or fake data.
- **COPY SCORE** copies a shareable score line to the clipboard.

## Controls

- Mouse / touch / drag: steer
- WASD / arrows: steer
- P: pause
- M: sound
- L: leaderboard
- Enter / Space / R: start or restart

## Game loop

- Pass through gates to score.
- Tighter passes pay more.
- Every 5 combo steps raises the multiplier, max x8.
- Crystals add score and combo.
- Blockers and missed gates remove a shield.
- Three shields; then game over.
- Speed increases with time and score.

## Design

See `DESIGN.md`. Dark arcade identity, solid panels, no gradients, delta-time loop, object pools, capped pixel ratio.
