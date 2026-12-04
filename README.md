# STARWARDEN — Survey the Veyl Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Arif201501/starwarden-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Arif201501/starwarden-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A make.fun entry for **best-space-exploration-game-20261204-1200**.

You are the pilot of the survey starship **KSV Kestrel**. The Veyl Reach sector
holds six uncharted planets and one 12-minute mission window. Scan them, survey
them all, and bring the Kestrel home to Halcyon Gate before the clock — or your
fuel — runs out.

## The sector

| Body | World | Resource |
| --- | --- | --- |
| Veyra | Ocean planet | Tidal Algae (Biomass) |
| Zharra | Desert planet | Sunspice Crystals |
| Kelo | Ice planet | Glacier Ice (Biomass) |
| Myrr | Jungle planet | Sporebloom (Biomass) |
| Ostra | Volcanic planet | Magma Glass (Crystals) |
| Nadir | Gas giant | Helium-3 |
| Halcyon Gate | Home station | Refuel + repair |

Hazards: an asteroid belt across the middle of the sector, two solar flare
zones that slowly eat hull, and a hard 12:00 mission clock. Derelict probes
drift in the dark — fly close to salvage them for bonus credits.

## Controls

- **W / ↑** thrust (Newtonian — the ship drifts, watch your momentum)
- **A / D / ← / →** turn · **S / ↓** brake · **Shift** boost (burns fuel fast)
- **Space** scan pulse — reveals planet resources in range
- **E (hold, near a planet)** survey — fills the survey ring, pays resources + credits
- **Click a planet** set a navigation target (dashed route line)
- **M** mute · **Enter** launch / restart

## Win / lose

- **Win:** survey all 6 planets, then return to Halcyon Gate. Score = credits
  earned + 2 credits per second left on the clock.
- **Lose:** fuel hits 0 (adrift), hull hits 0 (destroyed), or the 12:00 clock
  runs out.

## Tech

- Canvas 2D, top-down, 1280×720 view over a 3200×2400 sector, camera follows
  the ship. All art is procedural canvas — no external assets, no network
  requests, system font only.
- Sound is synthesized WebAudio oscillators (thrust hum, scan ping, pickup
  chime, survey fanfare, alarm). No audio files.
- Deterministic screenshot mode: `?shot=start|play|discover|end&seed=7`
  stages a real mid-game state for capture.

## Run it

```sh
node serve.ts        # game on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build dossier.json
```

## License

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
