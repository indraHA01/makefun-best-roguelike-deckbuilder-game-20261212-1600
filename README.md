# LANTERNFALL — a moth's roguelike deckbuilder descent

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/indraHA01/makefun-best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/indraHA01/makefun-best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder built for the [make.fun](https://make.fun) "best
roguelike deckbuilder game" bounty:
https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600

You are the last lantern-moth. The night has swallowed the hollow tree, and
the Dawn Bell at its roots is the only way back to morning. Descend **12
floors** of branching rooms, build a deck of wingbeats, pollen and moonlight,
read every enemy's intent before it moves — and ring the bell.

## How to play

- **Click a glowing room** on the map to choose your road: battles ⚔️, elites
  👁️ (relics!), rest hollows 🔥, treasure 🎁, a beetle peddler 🛒, mysteries
  ❓, and the Dawn Bell 🔔 on floor 12.
- **In combat:** you have 3 Energy 🔆 per turn and draw 5 cards. Click a card
  (or press **1–9**); targeted cards then ask you to click an enemy. **Space**
  ends your turn.
- **Read the INTENT bubble** above each enemy — it shows exactly what it will
  do next (attack damage, block, buff, debuff, summon). Block the big hits,
  race the buffs.
- **Statuses combine:** 🌼 Pollen ticks damage every turn, 🔆 Exposed makes
  attacks bite +50%, 💧 Dulled weakens enemy attacks, 🔥 Glow and 🧵 Shroud
  grow your attacks and block for the whole fight.
- After each victory, draft 1 of 3 cards (or skip to keep the deck lean).
  Elites and treasure grant **relics** with run-long effects.
- **D** views your deck, **M** toggles sound, **Esc** cancels targeting.
- Add `?seed=N` to the URL to replay the exact same tree.

## What's inside

- 30+ original cards across starter/common/uncommon/rare, 8 relics, 11 enemy
  types with distinct intent patterns, 2 elites and a summoning boss.
- A seeded branching map (12 floors) with shops, events, rest sites and
  treasure — no two descents alike.
- Hand-drawn SVG creatures, a fanned hand of legible cards, floating damage
  numbers, screen shake, and a fully synthesized WebAudio soundscape
  (night pad + card/enemy blips). **No image or audio files, no network
  requests** — everything plays offline from `game/`.

## Source layout

| File | Job |
|---|---|
| `game/src/cards.js` | Every card and relic as data; reward drafting |
| `game/src/enemies.js` | Night fauna: stats, encounters, intent patterns |
| `game/src/map.js` | The branching 12-floor descent map |
| `game/src/combat.js` | Fight engine: turns, energy, piles, damage, statuses |
| `game/src/render.js` | DOM views: HUD, title, map, combat, rewards, shop |
| `game/src/art.js` | Hand-drawn SVG creatures |
| `game/src/audio.js` | Synthesized WebAudio music and effects |
| `game/src/main.js` | Run state, screen flow, input |
| `game/src/style.css` | The night-forest look |

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome,
e.g. `node serve.ts` then http://localhost:8080 — or just open
`game/index.html` directly.

Hand in the entry with `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22), which
copies `game/` and `screenshots/` and writes `dossier.json` via
`vendor/makefun-game.ts`.

MIT licensed. Original names, art, sounds and theme — no commercial game was
copied.
