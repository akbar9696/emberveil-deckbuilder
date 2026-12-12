[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akbar9696/emberveil-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akbar9696/emberveil-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

# Emberveil — a roguelike deckbuilder


Built for the make.fun bounty **"Make the best roguelike deckbuilder game"**:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

Climb the drowned bell-tower as the Wickkeeper. Draft a deck of cinders and
chimes, read every enemy's intent a turn ahead, choose your route through
battles, elites, rests, shops and strange events — and silence
**The Drowned Bell** at the top. Death ends the run; every seed is a new tower.

## Play

Open `game/index.html` in a desktop browser. No build step, no network —
the game is plain HTML/CSS/JS and runs fully offline, even from `file://`.

- **Mouse:** click a card, then click an enemy to target it. Click END TURN.
- **Keys:** `1`–`9` pick a card · `E` / `Space` end turn · `M` view the map ·
  `Esc` cancel / close.
- **Energy:** 3 per turn, draw 5 cards. Block absorbs damage and resets.
- **Statuses:** Kindling burns before the enemy acts; Exposed takes +50%
  damage; Dimmed attacks for −25%; Might adds damage to every hit.
  Combine them: *Mark the Wick → Glass Dagger*, *Oil Flask → Fan the Flame*.

## What's inside

- 30+ original cards (attacks, skills, powers) with upgrades and combos:
  Kindling stacks, Exposed setups, block-as-damage, draw/discard, retain,
  exhaust, energy tricks.
- 14 original enemies with telegraphed intents — multi-hits, buffs, hexes,
  summons, mends and charged blows — plus 3 elites and a two-phase boss.
- A branching 10-floor map of rooms that ends the run, card rewards,
  a shop (cards, relics, card removal), rests (heal or upgrade), events,
  12 relics, gold, seeded runs and procedural WebAudio sound.

## Source layout

| File | Job |
| --- | --- |
| `game/js/cards.js` | Card pool, rarities, upgrades, reward rolls |
| `game/js/enemies.js` | Enemy stats, move sets (intents), encounters |
| `game/js/relics.js` | Passive relics and their hooks |
| `game/js/map.js` | Branching tower map generation + events |
| `game/js/state.js` | Seeded RNG and run state |
| `game/js/combat.js` | Turn engine: energy, hand, statuses, intents |
| `game/js/render.js` | Every screen as HTML, inline SVG art |
| `game/js/audio.js` | Procedural WebAudio effects |
| `game/js/main.js` | Input, room flow, shop/rest/event/reward logic |
| `game/css/style.css` | The ember-and-ink look, tuned for 1280×480 |
| `main.ts` | Hands `game/` + `screenshots/` in and writes `dossier.json` |
| `vendor/makefun-game.ts` | make.fun's dossier library, copied unmodified |

## Run the entry program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## License

MIT — see `LICENSE`. All names, art, cards and creatures are original.
