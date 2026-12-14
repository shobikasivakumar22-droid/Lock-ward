/* ==========================================================================
   LOCKED WARD — Level 2 Configuration: Surgical Ward
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { DOOR_STATES } = LW;
  LW.LEVEL_CONFIGS = LW.LEVEL_CONFIGS || [];

  LW.LEVEL_CONFIGS.push({
    id: 2,
    name: 'SURGICAL WARD',
    difficulty: 'HARD',
    initialObjective: 'Find 3 Electrical Components and restore power to the Surgical Panel.',
    parTime: 135,
    countdown: null,
    ambientDarkness: 0.74,
    themeAccent: '#24e0a8',
    mapWidth: 1600,
    mapHeight: 960,
    playerStart: { x: 140, y: 480 },
    exit: { x: 1495, y: 480, radius: 34, requiredPower: 100, label: 'SURGICAL ELEVATOR' },
    walls: [
      { x: 0, y: 0, w: 1600, h: 24 },
      { x: 0, y: 936, w: 1600, h: 24 },
      { x: 0, y: 0, w: 24, h: 960 },
      { x: 1576, y: 0, w: 24, h: 960 },
      // Pre-Op Lobby x=420 (open doorway y: 410..550)
      { x: 420, y: 310, w: 24, h: 100 },
      { x: 420, y: 550, w: 24, h: 386 },
      // North wall y=310 separating Theater A & Sterilization from Lobby/Corridor
      { x: 24, y: 310, w: 176, h: 24 },
      { x: 320, y: 310, w: 460, h: 24 },
      { x: 900, y: 310, w: 220, h: 24 },
      // Divider between Theater A & Sterilization Bay x=560
      { x: 560, y: 24, w: 24, h: 286 },
      // South Recovery Annex divider y=626 (Keycard door x: 680..800)
      { x: 444, y: 626, w: 236, h: 24 },
      { x: 800, y: 626, w: 320, h: 24 },
      // East Wing divider x=1120 (Power door y: 420..540)
      { x: 1120, y: 24, w: 24, h: 396 },
      { x: 1120, y: 540, w: 24, h: 396 }
    ],
    furniture: [
      { type: 'desk', x: 70, y: 350, w: 110, h: 46, solid: true },
      { type: 'table', x: 225, y: 135, w: 140, h: 64, solid: true },
      { type: 'monitor', x: 375, y: 145, w: 34, h: 34, solid: true },
      { type: 'cabinet', x: 610, y: 40, w: 120, h: 36, solid: true },
      { type: 'rubble', x: 645, y: 425, w: 58, h: 110, solid: true },
      { type: 'bed', x: 520, y: 850, w: 110, h: 54, solid: true },
      { type: 'bed', x: 820, y: 850, w: 110, h: 54, solid: true },
      { type: 'monitor', x: 940, y: 856, w: 34, h: 34, solid: true }
    ],
    doors: [
      {
        id: 'd2_timed',
        x: 780, y: 310, w: 120, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.TIMED,
        timedCycle: { open: 4.5, closed: 2.2, phase: 0 },
        label: 'STERILIZATION AIRLOCK'
      },
      {
        id: 'd2_keycard',
        x: 680, y: 626, w: 120, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.REQUIRES_KEYCARD,
        requiredItem: 'keycard',
        label: 'MORGUE ANNEX DOOR'
      },
      {
        id: 'd2_power_door',
        x: 1120, y: 420, w: 24, h: 120,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_POWER,
        requiredPower: 75,
        label: 'SURGICAL CORRIDOR GATE'
      }
    ],
    items: [
      { id: 'item2_comp1', type: 'component', x: 465, y: 165, label: 'Relay Coil' },
      { id: 'item2_batt', type: 'battery', x: 90, y: 90, label: 'Flashlight Cell' },
      { id: 'item2_comp2', type: 'component', x: 1020, y: 95, label: 'Capacitor Module' },
      { id: 'item2_key', type: 'keycard', x: 840, y: 95, label: 'Surgical Keycard' },
      { id: 'item2_comp3', type: 'component', x: 495, y: 740, label: 'Surge Regulator' }
    ],
    terminals: [
      {
        id: 'panel_2',
        kind: 'panel',
        x: 1015, y: 460, w: 54, h: 42,
        label: 'SURGICAL POWER PANEL',
        requiresItem: 'component',
        requiresCount: 3,
        consumeOnSolve: true,
        powerGrant: 50,
        puzzleConfig: {
          type: 'power_routing',
          title: 'SURGICAL CONDUIT ROUTER',
          instructions: 'Click conduit tiles to route power from IN (left) to OUT (right).',
          rows: 3,
          cols: 3,
          inRow: 1,
          outRow: 1,
          tiles: [
            { shape: 'L', rot: 2 }, { shape: 'I', rot: 0 }, { shape: 'L', rot: 3 },
            { shape: 'L', rot: 0 }, { shape: 'T', rot: 1 }, { shape: 'T', rot: 0 },
            { shape: 'L', rot: 1 }, { shape: 'I', rot: 1 }, { shape: 'L', rot: 2 }
          ]
        }
      }
    ],
    generators: [],
    switches: [
      {
        id: 'sw2_airlock_override',
        x: 700, y: 255,
        label: 'AIRLOCK OVERRIDE',
        color: '#2ee69d',
        overrideTimedDoorId: 'd2_timed'
      },
      {
        id: 'sw2_aux',
        x: 1025, y: 845,
        label: 'AUX BREAKER',
        color: '#3ef3ff',
        powerGrant: 25
      },
      {
        id: 'sw2_override',
        x: 1245, y: 210,
        label: 'EXIT GRID OVERRIDE',
        color: '#24e0a8',
        powerGrant: 25
      }
    ],
    hazards: [
      {
        type: 'moving_orb',
        points: [{ x: 145, y: 85 }, { x: 425, y: 85 }, { x: 425, y: 245 }, { x: 145, y: 245 }],
        speed: 145, radius: 20, pingPong: false, color: '#3ef3ff', damage: 20
      },
      { type: 'spark_zone', x: 655, y: 125, w: 80, h: 68, cycle: 3.6, warnDuration: 0.9, activeDuration: 1.2, damage: 20, phase: 0.4 },
      { type: 'spark_zone', x: 940, y: 125, w: 80, h: 68, cycle: 3.6, warnDuration: 0.9, activeDuration: 1.2, damage: 20, phase: 2.0 },
      { type: 'laser', x1: 875, y1: 334, x2: 875, y2: 626, cycle: 3.5, warnDuration: 0.9, onDuration: 1.3, damage: 25, phase: 0.5 },
      {
        type: 'moving_orb',
        points: [{ x: 540, y: 760 }, { x: 1015, y: 760 }],
        speed: 175, radius: 21, pingPong: true, color: '#ff6d8d', damage: 25
      },
      {
        type: 'moving_orb',
        points: [{ x: 1345, y: 165 }, { x: 1345, y: 790 }],
        speed: 185, radius: 22, pingPong: true, color: '#3ef3ff', damage: 25
      },
      {
        type: 'moving_orb',
        points: [{ x: 1430, y: 790 }, { x: 1430, y: 165 }],
        speed: 185, radius: 22, pingPong: true, color: '#b07aff', damage: 25
      }
    ],
    cables: [
      { points: [{ x: 1025, y: 845 }, { x: 1060, y: 845 }, { x: 1060, y: 500 }, { x: 1120, y: 500 }], powerThreshold: 25 },
      { points: [{ x: 1042, y: 481 }, { x: 1120, y: 481 }], powerThreshold: 75 },
      { points: [{ x: 1245, y: 210 }, { x: 1495, y: 210 }, { x: 1495, y: 480 }], powerThreshold: 100 }
    ],
    lights: [
      { x: 140, y: 480, radius: 170, minPower: 0, flicker: true, color: '#ff617c' },
      { x: 290, y: 170, radius: 230, minPower: 25, flicker: true, color: '#8ef5ff' },
      { x: 840, y: 170, radius: 230, minPower: 50, flicker: false, color: '#9cf6ff' },
      { x: 760, y: 480, radius: 260, minPower: 75, flicker: false, color: '#a5ffdf' },
      { x: 1400, y: 480, radius: 310, minPower: 100, flicker: false, color: '#b8ffef' }
    ],
    zones: [
      { x: 220, y: 610, text: 'PRE-OP LOBBY' },
      { x: 290, y: 75, text: 'THEATER A' },
      { x: 840, y: 255, text: 'STERILIZATION BAY' },
      { x: 775, y: 685, text: 'MORGUE ANNEX' },
      { x: 1355, y: 100, text: 'SURGICAL EXIT WING' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
