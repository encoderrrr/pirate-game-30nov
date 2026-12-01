# pirate-game-30nov

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/encoderrrr/pirate-game-30nov/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/encoderrrr/pirate-game-30nov/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

Entry for the [make.fun "Make the best pirate game" bounty](https://make.fun/bounty/best-pirate-game-20261130-1000).

## The game

**Salt & Thunder** is a complete top-down pirate sailing game on a charted sea. You captain the brig *Salt Fox* across a 3600×2600 chart of islands, rocks, a home port and buried treasure, while black-sailed raiders close in from the horizon.

- **Sailing with the wind** — the wind drifts and gusts; running with it is fast, beating into it is a crawl, so you tack. Trim sails (furled / half / full) to trade speed against control.
- **Cargo against speed** — every crate aboard drags the hull down a third at a full hold. Fish crates out of the sea, dig the buried X for gold, then sell the cargo at Port Gull and mend the hull with the profit. A full crew works the guns faster.
- **Cannon fire with an arc on the water** — the mouse aims the guns; a dashed range fan and landing dots are drawn on the sea before every shot. Broadsides fly both ways: raiders hold a firing range off your beam and loose volleys of their own.
- **A sea worth exploring** — seven named islands, a compass rose printed on the chart, a little chart in the corner showing islands, port, treasure and enemy sails, and a synthesized shanty loop with cannon booms and splashes (all WebAudio, no files).

## Controls

| Steer | Sails | Aim | Fire | Dig / trade | Music |
|---|---|---|---|---|---|
| ← / → or A / D | ↑ / ↓ or W / S | mouse | click or Space | E | M |

`Enter` sets sail, `R` sails again after the Fox goes down.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — `game/index.html` opens in desktop Chrome with no build step and no network requests. Screenshot scenes (`?shot=title|sail|battle|treasure`) stage a scene with the same code the player uses.

## Layout

- `game/index.html`, `game/style.css` — page and controls
- `game/src/config.js` — chart constants and tuning
- `game/src/random.js` — seeded random for a reproducible chart
- `game/src/world.js` — islands, rocks, port, treasure, wind
- `game/src/ship.js` — the Salt Fox: helm, sails, cargo, crew
- `game/src/enemy.js` — raider AI: closing in, holding range, broadsides
- `game/src/cannon.js` — volleys, balls in flight, the aiming arc
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sounds and the shanty loop
- `game/src/render.js` — sea, chart, ships, arc, crew & cargo panel
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — game loop, voyage state, digging and trading
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=encoderrrr&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
