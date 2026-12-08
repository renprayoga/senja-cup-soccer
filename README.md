# Senja Cup — Dusk Derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/renprayoga/senja-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/renprayoga/senja-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete five-a-side soccer game, played offline in a desktop browser
from static files. Built for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

## The match

Dusk over a village tournament: **Merapi FC** in ember red against
**Samudra FC** in ocean teal, under the floodlights of the Senja Cup
final. Two minutes on the clock, one cup on the line. You play Merapi —
the ringed player is yours.

## How to play

- **WASD / arrows** — move your player (control switches to the Merapi
  player nearest the ball when you defend, and to the ball carrier when
  you attack).
- **SHIFT** — sprint. Sprinting drains stamina; a tired winger cannot
  chase, so spend it shaping a move, not chasing the ball.
- **Z** — pass to the most open teammate upfield. **Click** — pass
  toward the teammate nearest the click.
- **X / Space / right-click** — shoot at the far corner. Shots rise;
  the keeper reads the flight and dives for the corner.
- **P** — pause. **M** — mute. **R** — play again after full time.
- **Enter** — kick off from the title screen.

## What is in the game

- A full match that can end: 2:00 clock, scoreboard, kickoff after
  every goal, goal kicks, and a full-time panel with the final score.
- Passing, pressing, shooting and stamina that reward shaping a move:
  teammates offer lanes, the nearest defender presses, the keeper
  anticipates where a shot will cross the line and parries what it
  reaches.
- Feel: a pass that travels, a shot that rises and drops, a crowd that
  jumps and throws confetti when the ball crosses the line, and
  synthesised WebAudio — kick thump, referee whistle, crowd roar.
- Look: a dusk sky with a low sun and floodlight glow, striped pitch
  with marked boxes and centre circle, readable kits with numbers, and
  a ball that reads at speed with a motion streak.

## Play it

```sh
node serve.ts        # serves game/ at http://127.0.0.1:8080/
```

No build step, no network request: `game/index.html` and its ES
modules are all the game needs.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the kit's vendored `buildDossier`.
