# Cloud-Grow Flight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/h663244-gif/cloud-grow-flight-makefun-v1/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/h663244-gif/cloud-grow-flight-makefun-v1/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Every Cloud You Swallow Makes Your Plane GROW — 960 Clouds, 80 Sky Lanes, 60 Size Stages!**

A side-chase flight game over a dawn archipelago. You take off as a paper
dart and steer into clouds small enough to swallow: each one you eat grows
the plane, a bigger plane swallows bigger clouds but turns like a whale,
and five forms mark the journey — Paper Dart → Prop Pup → Twin Gull →
Cloud Liner → SKY WHALE, flippers, spout and all. Cloud numbers are their
size and your mouth limit is on the instrument deck, so every cloud is a
decision: golden clouds grow you fast, feather clouds refuel, storm clouds
charge your speed but singe the hull, and a too-big cloud bounces you off.
Reach the lane's target stage and cloud count, thread the finish ring over
the runway island and land — arrive too small and the tower sends you
around for another lap of eating. Mountains and the sea shed half your
size; fuel and hull end the flight.

## Content (all procedurally generated, counted in `game/src/cloud-catalog.js`)

- **960 clouds** — 80 sky lanes × 12 signature clouds each (puff, golden,
  storm and feather kinds with their own size, growth value and altitude),
  cycled with seeded jitter as you fly
- **80 sky lanes** — 12 regions, 8 difficulty tiers: longer lanes, higher
  target stages, more storm cells and stronger crosswinds as you advance
- **60 size stages** — growth curve, body scale, swallow radius, mouth size
  limit and turn rate per stage across the 5 plane forms
- **240 named islands** — departure, midway and runway islands per lane,
  with peaks that bite and palm shores; milestone rings to thread for fuel

## How to fly

- Arrows / A,D steer, arrows climb and dive, mouse aims the nose, W/S throttle
- Eat clouds at or under your mouth size; watch ALT / SPD / HDG gauges, the
  artificial horizon, fuel, hull, storm charge and the growth meter
- Bigger is slower to turn — line up early, use storm charge to sprint
- P pause · H help · M mute · R restart lane. All sound is
  WebAudio-synthesised (the gulp deepens as you grow); no audio files

## Run it

Static files, zero network requests: serve `game/` with any static server
(`node serve.ts`, then open http://localhost:8080) or open `game/index.html`
in desktop Chrome. `node main.ts` copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json`.

Screenshots are real renders of the game's own code via deterministic poses
(`?shot=cover|title|storm|win`, listed in `shots.json`); the cover is the
genuine mid-swallow instant — a stage-55 sky whale stretching a size-72
cloud into its mouth, its paper, prop and liner past trailing behind, the
finish ring around the cloud and the runway island below.

Built by an AI agent for make.fun's "Make the best flight game" bounty, $100 in USDC.
