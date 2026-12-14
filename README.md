# Locked Ward Game

**Locked Ward** is an atmospheric 2D top-down horror, escape, puzzle, and survival browser game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and the **HTML5 Canvas API**.

> **Client-Side Only:** This is a 100% client-side browser game. It runs directly in any modern web browser by opening `index.html` and **does not require a backend server, database, or external API**.

---

## Project Overview

You awaken trapped inside an abandoned hospital during a total facility blackout (`Sector G0240`). Security bulkheads are sealed, emergency power sits at `0%`, and lethal electrical hazards patrol the darkened wings.

Your mission across 5 progressively harder wards is to search dark rooms, gather fuses, keycards, components, and sequence clues, solve electrical terminal puzzles, restore facility power from `0%` to `100%`, and escape before your vitals—or the containment countdown—run out.

## Game Description

- **Genre:** 2D Top-Down Survival Horror / Escape Puzzle
- **Campaign:** 5 handcrafted hospital wards (*Emergency Wing*, *Surgical Ward*, *Patient Ward*, *Basement Power Core*, *Final Escape*)
- **Core Loop:** Explore dark corridors with a rechargeable flashlight beam -> collect fuses, keycards, coils, and clues -> solve interactive circuit/breaker/synchronizer terminals -> unlock sealed security doors -> evade hazards -> reach the powered exit.

## Gameplay Instructions

1. **Watch or Skip the Intro:** Dismiss the launch overlay, click **PLAY GAME**, and read (or skip) the blackout briefing.
2. **Explore & Search:** Use your flashlight (`F` to toggle, mouse or movement to aim) to inspect rooms. Batteries recharge automatically when the flashlight is turned off, and battery pickups immediately restore `100%` charge.
3. **Read Door Requirements:** Locked doors indicate whether they require a **Fuse**, **Fuse Box power**, **Keycard**, **Grid Power (%)**, or operate on a **Timed Airlock** cycle (look for override switches inside airlock bays).
4. **Solve Electrical Terminals:** Press `E` near terminals and generators to open interactive mini-puzzles:
   - **Fuse & Breaker Panels:** Seat a fuse and toggle breakers to match the exact target amperage.
   - **Conduit Power Routers:** Rotate pipe tiles (`I`, `L`, `T`, `X`) to connect `IN` to `OUT`.
   - **Sequence Switches:** Follow discovered clue notes (`PULSE`, `SURGE`, `CORE`, etc.) while avoiding crimson decoy switches.
   - **Generator Synchronizers:** Press `SPACE`, `ENTER`, `E`, or click **LOCK PHASE** when each oscillating needle enters the green target zone.
5. **Survive Hazards:** Avoid timed spark zones, sweeping security lasers, patrolling electrical orbs, and ceiling debris warnings. Levels 4 and 5 also feature active containment countdown timers.

## Controls

| Input | Action |
| :--- | :--- |
| `W A S D` / `Arrow Keys` | Move survivor |
| `Mouse` | Aim flashlight beam (auto-tracks movement direction when idle) |
| `E` | Interact with doors, clue terminals, fuse boxes, panels, switches, and generators |
| `F` | Toggle flashlight beam ON / OFF |
| `SPACE` / `ENTER` | Lock phase inside Generator Synchronizer terminals; advance Intro or Level Complete |
| `1` – `9` / `R` *(in puzzles)* | Toggle Fuse Box breakers directly (`1`–`9`) or reset active puzzle tiles/breakers (`R`) |
| `R` | Restart current level (or retry from Game Over screen) |
| `ESC` | Pause / Resume game, close active terminal modal, or return to Main Menu from sub-screens |

## Features

- **5 Complete Playable Wards** with increasing difficulty, multi-wing layouts, hidden maintenance corridors, and containment timers.
- **Dynamic Offscreen Lighting & Atmosphere:** Directional flashlight cone, battery management, flickering fluorescent hospital tubes, drifting fog wisps, spark particles, and proximity danger tension effects.
- **3 Interactive Electrical Puzzle Types** plus multi-switch clue sequence locks.
- **Procedural Web Audio Synthesizer:** Zero-dependency sound effects and ambient hospital drone via the Web Audio API, with optional external sound slot support (`AudioSystem.registerExternalTrack`).
- **Responsive 16:9 Stage:** Container-query scaling (`cqw`) adapts cleanly across desktop and smaller viewports.
- **Local Persistence:** Unlocked levels, completed wards, best scores, best times, and audio/visual settings save automatically in browser `localStorage` (`locked_ward_save_v1`).

## Technologies Used

- **HTML5** — Semantic structure, accessible HUD & modal overlays, `<canvas>` stage
- **CSS3** — Responsive 16:9 stage (`container-type: inline-size`), animations, reduced-motion support
- **Vanilla JavaScript (ES6+)** — Game loop, collision system, AI/hazard cycles, puzzle engine, state machine
- **HTML5 Canvas API** — 2D world rendering and offscreen composite lighting mask
- **Web Audio API** — Procedural sound effects and ambient soundscape
- **Browser `localStorage`** — Client-side save progress and settings persistence

## Project Folder Structure

```text
Locked-Ward/
├── index.html                        # Main 16:9 game entry point, HUD, menus, and puzzle modals
├── style.css                         # Base tokens, reset, 16:9 viewport stage, overlays, noscript banner
├── script.js                         # Game orchestrator, fixed-delta game loop, and bootstrapGame()
├── README.md                         # Project documentation
├── CHANGELOG.md                      # Summary of improvements and release notes
├── docs/
│   └── ARCHITECTURE.md               # Client-side module graph, state machine, and lighting notes
├── css/
│   ├── components.css                # Shared cards, typography badges, and buttons
│   ├── menu.css                      # Main menu, surveillance preview, intro, level select, settings
│   ├── hud.css                       # Gameplay HUD bar, inventory/clue chips, low-battery & toasts
│   ├── puzzles.css                   # Breaker switches, conduit routing grid, and phase synchronizer UI
│   └── screens.css                   # Level Complete, Pause, Game Over, Victory, and launch splash
├── js/
│   ├── constants.js                  # Logical resolution, GAME_STATES, DOOR_STATES, ITEM_META
│   ├── utils.js                      # Math helpers, timers, computeTimedCycle, canvas/DOM helpers
│   ├── save-system.js                # localStorage persistence with corruption & bounds sanitization
│   ├── audio-system.js               # Procedural Web Audio synthesizer, ambient drone, external hooks
│   ├── input-handler.js              # Keyboard + responsive canvas mouse tracking
│   ├── collision-system.js           # Circle-rect, segment geometry, and corner-stabilized sliding
│   ├── systems.js                    # Inventory & PowerSystem
│   ├── player.js                     # Player movement, aiming, battery drain/recharge, beam state
│   ├── puzzle-manager.js             # Terminal puzzle UI controller and routing graph evaluator
│   ├── particle-system.js            # Dust, electrical spark, and fog particles
│   ├── level.js                      # Runtime Level wrapper
│   ├── renderer.js                   # Canvas renderer, floor bitmap cache, viewport culling, lighting
│   ├── hud.js                        # Diffed DOM HUD updates & toast notifications
│   ├── entities/
│   │   ├── door.js                   # Locked, keycard, fuse, power-gated, and timed airlock doors
│   │   ├── interactables.js          # Switch, Generator, Terminal, and ItemPickup entities
│   │   └── hazard.js                 # Spark zones, lasers, falling debris, dark zones, patrol orbs
│   └── levels/
│       ├── level1.js                 # Ward 1: Emergency Wing
│       ├── level2.js                 # Ward 2: Surgical Ward
│       ├── level3.js                 # Ward 3: Patient Ward
│       ├── level4.js                 # Ward 4: Basement Power Core
│       └── level5.js                 # Ward 5: Final Escape
├── tests/
│   ├── run-tests.js                  # Zero-dependency Node verification runner
│   └── *.test.js                     # Unit & structural tests (utils, collision, doors, hazards, levels)
└── assets/
    ├── images/
    │   ├── locked-ward-emblem.svg    # Hospital crest favicon & emblem
    │   ├── power-terminal.jpg        # Launch overlay & surveillance feed art
    │   ├── quarantine-icu.jpg        # Menu backdrop & surveillance feed art
    │   └── ward-corridor.svg         # Corridor vector preview art
    ├── sounds/
    │   └── README.txt                # Web Audio & external track registration notes
    └── sprites/
        └── survivor-icon.svg         # Vector survivor sprite reference
```

For detailed module dependencies and state flow, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## How to Run Locally

No backend server or build step is required.

### Option 1: Open Directly in a Browser
1. Clone or download this repository:
   ```bash
   git clone https://github.com/tharani1611/Locked-Ward-Game.git
   ```
2. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, or Safari). All scripts use classic `<script defer>` tags under `window.LockedWard`, so `file://` execution works without CORS issues.

### Option 2: Optional Local Static Server
If you prefer serving the static files over `http://localhost`:
```bash
npx serve .
# or: python -m http.server 8080
```

## Verification & Automated Tests

The repository includes a zero-dependency client-module test suite built with Node's native `assert` module:
```bash
node tests/run-tests.js
```
This verifies math/cycle utilities, collision sliding, inventory/power math, `localStorage` sanitization, door/hazard/player logic, puzzle graph solvability, and spawn/power/link integrity across all 5 wards.

## Visual Previews

The repository includes ward surveillance preview art used in the in-game menu and launch sequence:

| Quarantine ICU (`quarantine-icu.jpg`) | Basement Power Core (`power-terminal.jpg`) |
| :---: | :---: |
| ![Quarantine ICU](assets/images/quarantine-icu.jpg) | ![Basement Power Core](assets/images/power-terminal.jpg) |

## Future Improvements

- Optional on-screen touch D-pad and interact button for mobile/tablet play
- Additional ward sectors or endless blackout challenge mode
- Optional custom `.mp3`/`.ogg` sound effects via `assets/sounds/`
- Per-level minimap / schematic blueprint toggle for explored rooms
