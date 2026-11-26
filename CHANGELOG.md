# Gate Rush — Changelog

## 26 November 2026 — seed codes / duels

- Added full 8-character hex seed codes for every run.
- Added menu duel input and DUEL RUN button.
- Added `?seed=XXXXXXXX` URL prefill and same-course share links.
- Added duel mode HUD badge and seed line on game over.
- Added seed field to leaderboard entries and a seed column in the board.
- Added `FILTER BY SEED CODE` on the leaderboard.
- Verified duel code replay produces identical courses; URL seed prefill works; filter finds and rejects seeds correctly.

## 26 November 2026 — daily challenge

- Added deterministic daily run seeded from the UTC date.
- Added CLASSIC and DAILY RUN buttons; classic still uses random courses.
- Added daily seed display and HUD mode badge.
- Added separate daily board with DAILY / ALL-TIME tabs.
- Added shared seed in score copy text.
- Added fixed-step QA verification: same daily seed produces the same course; classic seeds differ.
- Verified daily save writes to both daily and all-time boards when eligible.

## 26 November 2026 — leaderboard

- Added local top-10 leaderboard saved in `localStorage`.
- Added tag entry on qualifying game-over runs, max 8 characters.
- Added leaderboard overlay from menu, game over, and `L` key.
- Added rank highlighting for the most recent saved run.
- Added clear-board control with confirmation.
- Added `COPY SCORE` share action.
- Added empty state and imported previous best as `BEST` when present.
- Verified leaderboard save, render, clear and responsive layout.

## 26 November 2026 — initial release

- Built Gate Rush, a fast Three.js browser arcade game.
- Added mouse, touch and keyboard steering.
- Added gates, crystals, blockers, combos, shields, speed ramp and local best score.
- Added pause, mute and restart controls.
- Added Vite build configured for GitHub Pages at `/gate-rush/`.
- Added `DESIGN.md` and `TOKEN-NARRATIVE.md`.
- Verified production build, gameplay scoring, pause/restart, responsive layout at 375/768/1280 and no runtime errors.
