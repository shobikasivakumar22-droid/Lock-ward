/* ==========================================================================
   LOCKED WARD — Level 5 Configuration: Final Escape
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { DOOR_STATES } = LW;
  LW.LEVEL_CONFIGS = LW.LEVEL_CONFIGS || [];

  LW.LEVEL_CONFIGS.push({
    id: 5,
    name: 'FINAL ESCAPE',
    difficulty: 'NIGHTMARE',
    initialObjective: 'Restore North ICU & South Trauma sub-grids (50% Power) and recover Keycard, Fuse & Components.',
    parTime: 240,
    countdown: 360,
    ambientDarkness: 0.80,
    themeAccent: '#3ef3ff',
    mapWidth: 2160,
    mapHeight: 1280,
    playerStart: { x: 160, y: 640 },
    exit: { x: 2055, y: 640, radius: 42, requiredPower: 100, label: 'MAIN HOSPITAL ENTRANCE' },
    walls: [
      { x: 0, y: 0, w: 2160, h: 24 },
      { x: 0, y: 1256, w: 2160, h: 24 },
      { x: 0, y: 0, w: 24, h: 1280 },
      { x: 2136, y: 0, w: 24, h: 1280 },
      // Lobby east wall x=500 (open arch y: 560..720)
      { x: 500, y: 400, w: 24, h: 160 },
      { x: 500, y: 720, w: 24, h: 184 },
      // North ICU divider y=400 (west open x: 200..320; east shortcut door x: 980..1100)
      { x: 24, y: 400, w: 176, h: 24 },
      { x: 320, y: 400, w: 660, h: 24 },
      { x: 1100, y: 400, w: 180, h: 24 },
      // ICU internal baffle x=460 (open y: 160..300)
      { x: 460, y: 24, w: 24, h: 136 },
      { x: 460, y: 300, w: 24, h: 100 },
      // South Trauma divider y=880 (west open x: 200..320; east open x: 980..1100)
      { x: 24, y: 880, w: 176, h: 24 },
      { x: 320, y: 880, w: 660, h: 24 },
      { x: 1100, y: 880, w: 180, h: 24 },
      // South Timed Airlock divider x=540 (timed door y: 1010..1130)
      { x: 540, y: 904, w: 24, h: 106 },
      { x: 540, y: 1130, w: 24, h: 126 },
      // East Reactor Hub divider x=1280 (Reactor door y: 560..720)
      { x: 1280, y: 24, w: 24, h: 536 },
      { x: 1280, y: 720, w: 24, h: 536 },
      // Main Entrance Blast divider x=1740 (Blast door y: 540..740)
      { x: 1740, y: 24, w: 24, h: 516 },
      { x: 1740, y: 740, w: 24, h: 516 }
    ],
    furniture: [
      { type: 'desk', x: 75, y: 495, w: 125, h: 48, solid: true },
      { type: 'monitor', x: 215, y: 500, w: 34, h: 34, solid: true },
      { type: 'bed', x: 75, y: 90, w: 110, h: 54, solid: true },
      { type: 'bed', x: 75, y: 220, w: 110, h: 54, solid: true },
      { type: 'cabinet', x: 1000, y: 40, w: 150, h: 36, solid: true },
      { type: 'rubble', x: 640, y: 580, w: 74, h: 110, solid: true },
      { type: 'pillar', x: 1410, y: 390, w: 72, h: 72, solid: true },
      { type: 'pillar', x: 1410, y: 820, w: 72, h: 72, solid: true }
    ],
    doors: [
      {
        id: 'd5_icu_shortcut',
        x: 980, y: 400, w: 120, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.REQUIRES_POWER,
        requiredPower: 25,
        autoOpenOnPower: true,
        label: 'ICU HUB SHORTCUT'
      },
      {
        id: 'd5_trauma_timed',
        x: 540, y: 1010, w: 24, h: 120,
        orientation: 'vertical',
        state: DOOR_STATES.TIMED,
        timedCycle: { open: 4.5, closed: 2.4, phase: 0.4 },
        label: 'TRAUMA AIRLOCK'
      },
      {
        id: 'd5_reactor_door',
        x: 1280, y: 560, w: 24, h: 160,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_KEYCARD,
        requiredItem: 'keycard',
        requiredPower: 50,
        label: 'MASTER CORE CHAMBER'
      },
      {
        id: 'd5_main_entrance',
        x: 1740, y: 540, w: 24, h: 200,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_POWER,
        requiredPower: 100,
        autoOpenOnPower: true,
        label: 'MAIN ENTRANCE BLAST DOORS'
      }
    ],
    items: [
      { id: 'item5_clue1', type: 'clue', x: 250, y: 115, label: 'ICU Sequence #1', clueId: 'icu1', clueDetail: 'ICU 1st: MED-A [CYAN]' },
      { id: 'item5_fuse', type: 'fuse', x: 625, y: 105, label: 'Master Fuse' },
      { id: 'item5_clue2', type: 'clue', x: 1140, y: 120, label: 'ICU Sequence #2', clueId: 'icu2', clueDetail: 'ICU 2nd: MED-B [VIOLET]' },
      { id: 'item5_comp1', type: 'component', x: 1170, y: 300, label: 'Core Coil A' },
      { id: 'item5_key', type: 'keycard', x: 170, y: 1155, label: 'Master Keycard' },
      { id: 'item5_batt', type: 'battery', x: 430, y: 1155, label: 'Heavy Cell' },
      { id: 'item5_comp2', type: 'component', x: 1170, y: 1145, label: 'Core Coil B' }
    ],
    terminals: [
      {
        id: 'panel_5_trauma',
        kind: 'panel',
        x: 845, y: 1055, w: 56, h: 42,
        label: 'TRAUMA POWER ROUTER',
        powerGrant: 25,
        puzzleConfig: {
          type: 'power_routing',
          title: 'TRAUMA SUB-GRID ROUTER',
          instructions: 'Route trauma energy from IN to OUT to supply 25% grid power.',
          rows: 3,
          cols: 3,
          inRow: 1,
          outRow: 1,
          tiles: [
            { shape: 'L', rot: 3 }, { shape: 'I', rot: 0 }, { shape: 'L', rot: 0 },
            { shape: 'T', rot: 0 }, { shape: 'T', rot: 1 }, { shape: 'L', rot: 2 },
            { shape: 'L', rot: 2 }, { shape: 'I', rot: 0 }, { shape: 'L', rot: 1 }
          ]
        }
      }
    ],
    generators: [
      {
        id: 'gen_5_master',
        x: 1495, y: 604, w: 104, h: 74,
        label: 'MASTER HOSPITAL GENERATOR',
        requiresItem: 'fuse',
        requiresCount: 1,
        requiresSecondItem: 'component',
        requiresSecondCount: 2,
        powerGrant: 50,
        puzzleConfig: {
          type: 'generator_sync',
          title: 'MASTER REACTOR OVERRIDE',
          instructions: 'Lock all 3 hospital power phases in the green zone to restore 100% power!',
          columns: 3,
          baseSpeed: 2.9,
          minZone: 34,
          maxZone: 66
        }
      }
    ],
    switches: [
      { id: 'sw5_med_a', x: 740, y: 245, label: 'MED-A', color: '#3ef3ff', sequenceGroup: 'icu_seq', powerGrant: 12.5 },
      { id: 'sw5_fault', x: 890, y: 245, label: 'FAULT', color: '#ff3e5e', sequenceGroup: 'icu_seq', isDecoy: true },
      { id: 'sw5_med_b', x: 1040, y: 245, label: 'MED-B', color: '#b07aff', sequenceGroup: 'icu_seq', powerGrant: 12.5 },
      {
        id: 'sw5_trauma_override',
        x: 625, y: 960,
        label: 'AIRLOCK OVERRIDE',
        color: '#2ee69d',
        overrideTimedDoorId: 'd5_trauma_timed'
      }
    ],
    sequencePuzzles: {
      icu_seq: {
        order: ['sw5_med_a', 'sw5_med_b'],
        unlocksDoorId: 'd5_icu_shortcut',
        successToast: 'ICU GRID RESTORED (+25% POWER)!'
      }
    },
    hazards: [
      {
        type: 'moving_orb',
        points: [{ x: 560, y: 170 }, { x: 1120, y: 170 }],
        speed: 195, radius: 20, pingPong: true, color: '#3ef3ff', damage: 25
      },
      { type: 'laser', x1: 350, y1: 24, x2: 350, y2: 400, cycle: 3.2, warnDuration: 0.85, onDuration: 1.25, damage: 25, phase: 0.4 },
      { type: 'dark_zone', x: 24, y: 904, w: 516, h: 352 },
      { type: 'spark_zone', x: 240, y: 1030, w: 86, h: 72, cycle: 3.4, warnDuration: 0.85, activeDuration: 1.15, damage: 25, phase: 0.6 },
      { type: 'falling_hazard', x: 730, y: 1120, radius: 46, cycle: 3.3, warnDuration: 1.2, activeDuration: 0.65, damage: 25, phase: 0.9 },
      {
        type: 'moving_orb',
        points: [{ x: 870, y: 470 }, { x: 870, y: 810 }],
        speed: 205, radius: 21, pingPong: true, color: '#b07aff', damage: 25
      },
      { type: 'laser', x1: 1090, y1: 424, x2: 1090, y2: 880, cycle: 3.2, warnDuration: 0.85, onDuration: 1.2, damage: 25, phase: 1.6 },
      {
        type: 'moving_orb',
        points: [{ x: 1410, y: 495 }, { x: 1660, y: 495 }, { x: 1660, y: 785 }, { x: 1410, y: 785 }],
        speed: 230, radius: 22, pingPong: false, color: '#ff3e5e', damage: 25
      },
      { type: 'spark_zone', x: 1855, y: 460, w: 80, h: 74, cycle: 3.0, warnDuration: 0.8, activeDuration: 1.1, damage: 20, phase: 0.2 },
      { type: 'spark_zone', x: 1855, y: 745, w: 80, h: 74, cycle: 3.0, warnDuration: 0.8, activeDuration: 1.1, damage: 20, phase: 1.7 }
    ],
    cables: [
      { points: [{ x: 740, y: 245 }, { x: 1040, y: 245 }, { x: 1040, y: 400 }], powerThreshold: 25 },
      { points: [{ x: 873, y: 1076 }, { x: 1040, y: 1076 }, { x: 1040, y: 640 }, { x: 1280, y: 640 }], powerThreshold: 50 },
      { points: [{ x: 1547, y: 641 }, { x: 1740, y: 641 }], powerThreshold: 100 }
    ],
    lights: [
      { x: 160, y: 640, radius: 200, minPower: 0, flicker: true, color: '#ff526d' },
      { x: 840, y: 200, radius: 300, minPower: 25, flicker: false, color: '#a8f6ff' },
      { x: 860, y: 1060, radius: 300, minPower: 50, flicker: false, color: '#a2ffdf' },
      { x: 920, y: 640, radius: 360, minPower: 50, flicker: false, color: '#b5f5ff' },
      { x: 1545, y: 640, radius: 420, minPower: 100, flicker: false, color: '#e6ffff' },
      { x: 1960, y: 640, radius: 420, minPower: 100, flicker: false, color: '#e8fff7' }
    ],
    zones: [
      { x: 250, y: 640, text: 'MAIN LOBBY' },
      { x: 820, y: 85, text: 'NORTH ICU WING' },
      { x: 860, y: 955, text: 'SOUTH TRAUMA WING' },
      { x: 1545, y: 520, text: 'MASTER REACTOR HUB' },
      { x: 1940, y: 640, text: 'ENTRANCE HALL' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
