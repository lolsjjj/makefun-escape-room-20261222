# 🔔 THE TIDE BELL — escape the lamp room before the tide takes the stair

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/lolsjjj/makefun-escape-room-20261222/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/lolsjjj/makefun-escape-room-20261222/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

You are the relief keeper, locked in a lighthouse lamp room during a storm.
The tide is drowning the stair. **One room, one frame, 12 minutes** — escape
or signal before the water takes the door.

## The room

- **42 clickable hotspots**, each with its own examine text and a hover label
- **3 chained locks**: a 3-dial desk drawer, a 4-digit keypad wall safe, and
  the padlocked iron door plus the dead lamp mechanism
- **A clue hidden in plain sight**: the tide chart pinned to the wall and the
  stopped clock together spell the drawer code; the bell's cast year and the
  keeper's plaque join into the safe code — every number is in the room
- **10 collectible items** with real combinations: oil the rusted crank,
  unscrew the fuse panel, seat the fuse, light the wick, fire the flare
- **2 endings**: ring the tide bell in the pattern the log describes so the
  boat knows you, or turn the lamp full and escape by the gallery
- **Hints that wait**: 3 tiers per stage, but the hint button only unlocks
  after 45 seconds without progress or 6 fruitless clicks
- Countdown tide gauge, score (time, exploration, hints, flare, ending),
  localStorage save, keyboard support (Esc, H, number keys), and fully
  synthesized WebAudio sound — clicks, dial ticks, keypad beeps, the bell

## Play

Static files, no build step, no network: serve `game/` with any static HTTP
server and open `index.html` in desktop Chrome. Click the room to search it;
select an inventory item, then click where to use it.

Screenshot states: `?shot=cover`, `?shot=keypad`, `?shot=logbook`,
`?shot=ending` render real mid-game states for the entry screenshots.

## Source layout

- `game/src/scene.js` — the whole lamp room as one inline SVG frame
- `game/src/hotspots.js` — every clickable thing: position, label, examine text
- `game/src/puzzles.js` — lock chain, codes, item uses, endings, scoring (pure)
- `game/src/inventory.js` — the always-visible inventory bar
- `game/src/hints.js` — three hint tiers per stage
- `game/src/audio.js` — WebAudio-synthesized clicks, ticks and bell
- `game/src/main.js` — wiring: clicks, panels, timer, save, endings

MIT licensed. An original room, story and sounds, built for make.fun.
Verified by a scripted walkthrough that plays the full solution chain to
both endings, so the room cannot softlock and every clue is findable in-game.
