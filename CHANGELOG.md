# Changelog

All notable improvements and releases for **Locked Ward** (100% client-side HTML5/CSS3/Vanilla JS browser game).

## [Unreleased / Showcase Release]

### Architecture & Code Organization
- Restored root `index.html` entry point and added `.gitignore` excluding local archive/backup artifacts.
- Modularized `script.js` into focused `window.LockedWard` IIFE modules (`js/constants.js`, `js/utils.js`, `js/save-system.js`, `js/audio-system.js`, `js/input-handler.js`, `js/collision-system.js`, `js/systems.js`, `js/entities/*`, `js/player.js`, `js/puzzle-manager.js`, `js/particle-system.js`, `js/level.js`, `js/levels/level1..5.js`, `js/renderer.js`, `js/hud.js`) while preserving direct `file://` execution.
- Split monolithic `style.css` into `css/components.css`, `css/menu.css`, `css/hud.css`, `css/puzzles.css`, and `css/screens.css`.
- Added JSDoc documentation across core engine modules and created `docs/ARCHITECTURE.md`.

### Gameplay, Audio & UI Polish
- Fixed arrow-key viewport scrolling and DOM button focus stealing Space/Enter triggers during active gameplay.
- Enabled cursor aiming while moving, added `1`–`9` / `R` shortcuts in terminal puzzles, `R` retry on Game Over, `Escape` on Intro, and `Enter`/`Space` advance on Level Complete.
- Fixed puzzle completion timer races, ambient Web Audio node cleanup, and delayed cue timer cancellation when muted.
- Added flashlight toggle SFX, final-10-second countdown tick cues, low-battery HUD warning styling, and subtle beam flicker below 15% battery.
- Added `visibilitychange` auto-pause, Pause screen active level indicator (`#pauseSubtitle`), and Par Time + Damage summary pills on Level Complete.
- Added two-pass corner collision stabilization, timed airlock remaining-seconds prompts, off-screen exit directional compass, stenciled floor zone labels across all 5 wards, offscreen floor bitmap caching, and camera viewport culling.

### Accessibility, Storage & Testing
- Scoped `aria-live="polite"` notifications cleanly to `#hudObjective`, synchronized `aria-pressed` states on settings and puzzle buttons, added `prefers-reduced-motion` support, and added a styled `<noscript>` banner.
- Hardened `SaveSystem` (`localStorage`) against malformed JSON, negative values, and out-of-range level indices.
- Added a zero-dependency Node verification suite (`node tests/run-tests.js`) covering utilities, collisions, inventory/power, save sanitization, doors, hazards, player mechanics, puzzle graphs/breakers, and structural validation across all 5 levels.
