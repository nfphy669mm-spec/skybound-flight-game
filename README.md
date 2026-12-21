# SKYBOUND POST — Island Air-Mail Flight Simulator: 6 Sorties, 5 Islands, Rings, Cargo Drops, Photo Beacons, Storm & Night Runs, Hangar Upgrades and a Runway Landing

A chase-view pseudo-3D flight game built for the make.fun **"Make the best flight game"** bounty. You are the island postie: fly a striped mail plane over procedural islands — coast, fields, forest, snow-capped peaks, harbours, lighthouses and wind turbines — threading glowing rings, dropping mail crates into painted target circles, photographing beacon towers, and finally landing on runway 09 at sunrise.

## The campaign: 6 sorties, 5 named islands, 53 objectives

| # | Sortie | Island | Conditions | Objectives |
| --- | --- | --- | --- | --- |
| 1 | Dawn Post | Coral Cay | dawn, gentle air | 8 rings |
| 2 | Harbor Photographer | Port Azure | noon | 5 photo beacons + 3 rings |
| 3 | Crosswind Cargo | Ternwick Isles | golden hour, gusting crosswind | 5 cargo drops + 4 rings |
| 4 | Storm Runner | Gullspire | rain squall, turbulence, dark storm clouds | 10 rings |
| 5 | Night Mail | Lantern Reef | moonlight, lit beacons and windows | 4 cargo + 3 photos + 4 rings |
| 6 | Sunrise Homecoming | Coral Cay | sunrise | 6 rings + 1 cargo, then a judged runway landing |

Between sorties you pick **1 of 3 hangar upgrades** from a pool of 6 (turbo engine, long-range tank, reinforced hull, wide-guide rings, cargo parachutes, telephoto lens). There are **8 achievements** (First Thread, On a Roll, Bullseye Postie, Shutterbug, Storm Runner, Night Owl, Greased It, Island Ace), a combo multiplier for chained rings, centre-of-ring and bullseye bonuses, fuel cans and repair wrenches to collect, and a persistent best score.

## Flying

- **Chase view** over a projected terrain mesh built from the same height function as the physics: ocean, sand, patchwork fields, forest, rock and snow, with fog, distant island silhouettes, clouds, hot-air balloons, birds, boats and houses with lit windows.
- **Full cockpit HUD**: heading compass tape, altitude and airspeed tapes, a lit instrument cluster (artificial horizon, altimeter, airspeed dial), objective banner with distance and a projected gold target marker, crosswind readout, fuel/hull bars, vertical-speed readout, and an island **minimap** showing the course, objectives and runway.
- **Flight model**: banking turns, climb/dive with speed bleed, boost and brake, stall warning and sink, crosswind gusts that push the plane (and drifting cargo), terrain strikes, storm-cloud turbulence, and warnings for stall, low fuel and terrain.
- **Landing finale**: approach lights, threshold markings, touchdown zone and PAPI lights; touchdown is judged on speed, centring and descent rate — "greased it" earns 1,500 points.
- **Procedural WebAudio**: engine hum pitched by airspeed, wind noise, combo-pitched ring chimes, cargo thuds, camera shutter, warning beeps and fanfares. No audio files.
- Title, sortie briefings, pause, upgrade hangar, game-over and victory screens; deterministic courses via `?seed=N`.

## Controls

| Action | Controls |
| --- | --- |
| Steer / climb / dive | `W A S D` or arrow keys, or move the mouse |
| Boost / brake | `SHIFT` boost · `CTRL` or `B` brake (brake to land!) |
| Drop cargo | `SPACE` or click |
| Photograph beacon | `C` when the tower is in range ahead |
| Pause / mute / restart | `P` or `ESC` · `M` · `R` |
| Start / confirm | `ENTER`, `SPACE` or click; upgrades on `1`–`3` or click |

## Run it

Open `game/index.html` in desktop Chrome, or serve the folder with any static file server. No build step, no libraries, no network requests — everything is hand-drawn canvas and procedural audio. Screenshot scenes are reproducible with `?shot=cover|start|play|landing&seed=1`.

## Project structure

```text
entry/
├── main.ts                  # make.fun kit entry: copies game/ + screenshots/, writes dossier.json
├── vendor/makefun-game.ts   # vendored make.fun library (unchanged from kit)
├── shots.json               # screenshot scenes
├── screenshots/             # 4 real browser renders (1-cover.jpg is the cover)
└── game/
    ├── index.html
    └── src/
        ├── config.js   # 6 sorties, day phases, upgrades, achievements
        ├── world.js    # terrain, flight model, objectives, cargo, landing
        ├── render.js   # chase-view pseudo-3D scene and the mail plane
        ├── hud.js      # compass/tapes/instruments/minimap and all screens
        ├── input.js    # keyboard + mouse
        ├── audio.js    # procedural WebAudio
        ├── shots.js    # deterministic screenshot scenes
        ├── random.js   # seeded RNG
        └── main.js     # game state machine
```

## make.fun entry

Entered on make.fun: [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200)

![make.fun badge](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/nfphy669mm-spec/skybound-flight-game/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/nfphy669mm-spec/skybound-flight-game/reward.svg)
