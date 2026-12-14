# Locked Ward — Frontend Architecture

**Locked Ward** is a 100% client-side 2D survival-horror and puzzle escape game built with semantic HTML5, modular CSS3, and Vanilla JavaScript (`HTML5 Canvas` + `Web Audio API` + `localStorage`).

---

## 1. Zero-Backend / Direct `file://` Design

- **No backend server, database, or bundler:** Opening `index.html` directly over `file://` or serving the folder via any static HTTP server runs the full game.
- **Classic `<script defer>` script loading:** Scripts attach cleanly to a shared `window.LockedWard` namespace (`LW`) inside IIFEs instead of using `<script type="module">`, avoiding `file://` CORS restrictions while preserving strict module boundaries and Node compatibility (`globalThis.LockedWard`).

---

## 2. Script Load Order & Dependency Graph

Scripts are loaded via `defer` in `index.html` in strict topological order:

1. `js/constants.js` — Logical canvas dimensions (`1280x720`), `GAME_STATES`, `DOOR_STATES`, and `ITEM_META`.
2. `js/utils.js` — Math (`clamp`, `lerp`, `dist`), formatting (`formatTime`), timed cycle calculation (`computeTimedCycle`), DOM focus helper (`blurActiveControl`), and rounded-rect drawing.
3. `js/save-system.js` — `localStorage` persistence (`locked_ward_save_v1`) with strict schema sanitization on load.
4. `js/audio-system.js` — Procedural Web Audio synthesizer, filtered ambient ward drone, cue timer cancellation on mute, and optional external track registration.
5. `js/input-handler.js` — Keyboard (`WASD`/Arrows/`E`/`F`/`R`/`Escape`/`Space`/`Enter`/`1`–`9`), mouse aiming coordinates mapped cleanly to the `1280x720` stage, and `clearAll()` focus/blur safety.
6. `js/collision-system.js` — Circle-vs-rect overlap, push-out resolution, laser segment intersection, and two-pass corner-stabilized sliding (`moveWithCollision`).
7. `js/systems.js` — `Inventory` (keyed item map + deduplicated clue log) and `PowerSystem` (`0–100%` power smoothing & surge flash).
8. `js/entities/door.js` — `Door` (`LOCKED`, `REQUIRES_FUSE`, `REQUIRES_KEYCARD`, `REQUIRES_POWER`, `TIMED`, `UNLOCKED`) with timed countdown prompts and auto-power unlock events.
9. `js/entities/interactables.js` — `Switch`, `Generator`, `Terminal`, and `ItemPickup`.
10. `js/entities/hazard.js` — `Hazard` (`spark_zone`, `laser`, `falling_hazard`, `dark_zone`, and waypoint-patrolling `moving_orb`).
11. `js/player.js` — `Player` movement, smooth cursor/velocity aiming, battery drain/recharge, low-battery beam state (`getFlashlightBeamState`), and knockback damage frames.
12. `js/puzzle-manager.js` — Interactive DOM terminal overlay for `fuse_breaker`, `power_routing`, and `generator_sync`, with keyboard shortcuts and static routing graph evaluator.
13. `js/particle-system.js` — Bounded ambient dust, electrical sparks, and fog-wisp particles.
14. `js/levels/level1.js` … `js/levels/level5.js` — Handcrafted configurations appended to `LW.LEVEL_CONFIGS`.
15. `js/level.js` — Runtime `Level` wrapper instantiating entities, solid collider lists, and per-frame door/hazard updates.
16. `js/renderer.js` — World geometry, offscreen floor bitmap cache (`ensureFloorCache`), camera viewport culling (`isRectInView`), composite darkness mask + volumetric flashlight cone, exit compass indicator, and procedural main-menu diorama.
17. `js/hud.js` — Diffed DOM HUD updates, low-battery visual warning, countdown danger states, and toast queue.
18. `script.js` — `Game` orchestrator, `requestAnimationFrame` delta-clamped loop, state transitions, and `bootstrapGame()`.

---

## 3. Stylesheet Structure

- `style.css` — CSS custom properties, reset, 16:9 container-query `.game-viewport` (`cqw`), `<canvas>` layer, tension/vignette overlays, and `<noscript>` fallback.
- `css/components.css` — Shared modal cards, typography badges, and button styles.
- `css/menu.css` — Main menu, ward surveillance feed preview, briefing intro, Level Select, How To Play, and Settings panels.
- `css/hud.css` — Top bar, bottom objective/inventory chips, low-battery alert state, and toast notifications.
- `css/puzzles.css` — Terminal overlay, breaker switches, conduit routing grid tiles, and generator phase synchronizer bar.
- `css/screens.css` — Level Complete breakdown, Pause, Game Over, Victory sequence, animated launch splash, responsive `@media (max-width: 768px)`, and `@media (prefers-reduced-motion: reduce)`.

---

## 4. Game State Machine & Loop

`Game.setState(next)` coordinates active DOM overlays, HUD visibility, timer cleanup, and input resets (`input.clearAll()` when leaving gameplay):

- **Menu states:** `MENU`, `INTRO`, `LEVEL_SELECT`, `HOW_TO_PLAY`, `SETTINGS`
- **Active gameplay:** `PLAYING`, `PUZZLE`, `PAUSED` (also auto-triggered on `visibilitychange` when hidden)
- **End states:** `LEVEL_COMPLETE`, `GAME_OVER`, `VICTORY`

Fixed-frame safety: frame deltas are clamped (`dt <= 0.05s`) inside `Game.loop()` so tab switching or frame stalls never tunnel entities through walls.

---

## 5. Automated Client-Side Verification

The `tests/` directory provides a zero-dependency Node verification suite (`node tests/run-tests.js`) using built-in `node:assert/strict` and `node:fs` modules. It validates utilities, collision geometry, inventory/power math, `localStorage` sanitization, door/hazard/player logic, puzzle routing/breaker solvability, and structural integrity across all 5 level files without altering the browser-first runtime.
