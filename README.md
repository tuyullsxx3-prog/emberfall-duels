# Emberfall Duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/tuyullsxx3-prog/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/tuyullsxx3-prog/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Outplay the Ashen Dealer at an ember-lit tavern table.

You start at 30 life, the Dealer at 26 (he draws first). Energy grows from 3 to 8. Summon
creatures — Cinder Sprites, Ember Knights, Coal Golems, a Magma Titan —
and hurl spells: Ember Blast, Rekindle, War Banner, Ashfall. Keywords
matter: **Guard** creatures must be attacked first, **Swift** creatures
strike the turn they arrive, **Drain** creatures heal your hero as they
bite. First hero to 0 life loses; win with life to spare for the rank of
Ember Legend.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts   # then open http://localhost:8091
```

No build step and no network requests: realistic painted art ships as
local files in `game/assets/` (tavern table, one portrait per card, the
Ashen Dealer, the challenger, ornate card backs), the canvas composites
cards, HUD and effects over it, and every sound is synthesized with
WebAudio.

## Controls

- **Click a hand card** — play it (targeted spells then click a target)
- **Click a ready creature, then an enemy** — attack
- **END TURN button** or **Space** — pass to the Dealer
- **1–7** — play a hand card · **Enter** — start · **R** — duel again
- **M** — mute · **Esc** — cancel selection

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules:
  `cards.js` the card pool, `world.js` rules and the Dealer's brain,
  `render.js` all drawing, `audio.js` synthesized sound, `rng.js`,
  `main.js` shell and input)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` out and
  writes `dossier.json` via `vendor/makefun-game.ts`
- `tests/` — `node --test tests/duel.test.mjs`
- `screenshots/` — the four entry screenshots (title, table, victory, defeat)

MIT licensed. Original idea, art, sounds and names.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rsp23kjf&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
