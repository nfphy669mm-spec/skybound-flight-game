# Skybound — A Tiny Flight Game

A polished, single-file browser flight game built for the make.fun **“Make the best flight game”** bounty.

Pilot a tiny orange plane through a bright, cloud-filled sky. Dodge floating rocks, storm clouds, and hot-air balloons; collect golden stars; grab shields and spare lives; and survive as the wind — and the difficulty — keeps rising.

## Play

### Option 1: Open the file directly

Open `index.html` in any modern desktop or mobile browser. No build step, server, account, or internet connection is required.

### Option 2: Run a local server

From this directory:

```bash
python3 -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

Any static file server works because the game has no external dependencies.

## Controls

| Action | Controls |
| --- | --- |
| Fly | `WASD` or arrow keys |
| Fly with pointer | Click/tap and drag with mouse or touch |
| Pause / resume | `P`, `Esc`, or the pause button |
| Mute / unmute | `M` or the sound button |
| Restart | `R` |
| Start / confirm | `Enter` or `Space` |

## Gameplay

- **3 lives:** Collisions cost one life and briefly make the plane invulnerable.
- **Golden stars:** Worth 50 points each and usually appear in arcs, waves, lines, or rings.
- **Shield pickup:** Blocks the next collision.
- **Heart pickup:** Restores one life, up to the maximum of three.
- **Near-progress bonus:** Passing an obstacle awards 15 points.
- **Rising difficulty:** Scroll speed, obstacle frequency, score rate, and level increase over time.
- **Best score:** Saved locally in the browser with `localStorage` when available.

## Presentation and tech

- One self-contained `index.html` with inline CSS and JavaScript
- Canvas-rendered plane, obstacles, collectibles, mountains, birds, sun, and parallax clouds
- Particle trails, collect bursts, impact effects, floating score text, screen shake, and damage vignette
- Procedural WebAudio sound effects and engine hum; no audio files required
- Responsive layout with device-pixel-ratio scaling for crisp rendering
- Mouse, keyboard, and touch input
- Automatic pause when the tab loses focus or becomes hidden
- No external fonts, images, libraries, trackers, or network requests

## Project structure

```text
flight-game/
├── index.html   # Complete game
└── README.md    # This file
```

## Browser support

Works in current versions of Chrome, Edge, Firefox, and Safari. Sound starts after the first user interaction, as required by browser autoplay policies.

## make.fun entry

Entered on make.fun: [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200)

![make.fun badge](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/nfphy669mm-spec/skybound-flight-game/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/nfphy669mm-spec/skybound-flight-game/reward.svg)
