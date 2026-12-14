/* ==========================================================================
   LOCKED WARD — Level 3 Configuration: Patient Ward
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { DOOR_STATES } = LW;
  LW.LEVEL_CONFIGS = LW.LEVEL_CONFIGS || [];

  LW.LEVEL_CONFIGS.push({
    id: 3,
    name: 'PATIENT WARD',
    difficulty: 'HARD',
    initialObjective: 'Search patient rooms for 3 sequence clues, then activate switches in order.',
    parTime: 165,
    countdown: null,
    ambientDarkness: 0.78,
    themeAccent: '#b07aff',
    mapWidth: 1760,
    mapHeight: 1040,
    playerStart: { x: 150, y: 520 },
    exit: { x: 1645, y: 760, radius: 34, requiredPower: 100, label: 'OBSERVATION STAIRWELL' },
    walls: [
      { x: 0, y: 0, w: 1760, h: 24 },
      { x: 0, y: 1016, w: 1760, h: 24 },
      { x: 0, y: 0, w: 24, h: 1040 },
      { x: 1736, y: 0, w: 24, h: 1040 },
      // Nurse Check-In x=420 (open y: 450..590)
      { x: 420, y: 364, w: 24, h: 86 },
      { x: 420, y: 590, w: 24, h: 110 },
      // North wall y=340 (door to Ward 301 at x: 180..300; door from Ward 302 at x: 840..960)
      { x: 24, y: 340, w: 156, h: 24 },
      { x: 300, y: 340, w: 540, h: 24 },
      { x: 960, y: 340, w: 260, h: 24 },
      // Divider Ward 301/302 x=600 (door y: 120..240)
      { x: 600, y: 24, w: 24, h: 96 },
      { x: 600, y: 240, w: 24, h: 100 },
      // South wall y=700 (open into dark maintenance x: 160..280; shortcut fuse door x: 840..960)
      { x: 24, y: 700, w: 136, h: 24 },
      { x: 280, y: 700, w: 560, h: 24 },
      { x: 960, y: 700, w: 260, h: 24 },
      // Hidden passage divider x=560 (stops at y=890 leaving y: 890..1016 hidden vent corridor!)
      { x: 560, y: 724, w: 24, h: 166 },
      // East Observation divider x=1220 (Security door y: 460..580)
      { x: 1220, y: 24, w: 24, h: 436 },
      { x: 1220, y: 580, w: 24, h: 436 },
      // Master Breaker room inside East Wing y=300 (Keycard door x: 1360..1460)
      { x: 1244, y: 300, w: 116, h: 24 },
      { x: 1460, y: 300, w: 276, h: 24 }
    ],
    furniture: [
      { type: 'desk', x: 75, y: 410, w: 95, h: 46, solid: true },
      { type: 'bed', x: 70, y: 85, w: 108, h: 52, solid: true },
      { type: 'bed', x: 70, y: 205, w: 108, h: 52, solid: true },
      { type: 'cabinet', x: 350, y: 40, w: 140, h: 36, solid: true },
      { type: 'bed', x: 680, y: 65, w: 108, h: 52, solid: true },
      { type: 'monitor', x: 800, y: 72, w: 34, h: 34, solid: true },
      { type: 'rubble', x: 340, y: 780, w: 110, h: 62, solid: true },
      { type: 'bed', x: 775, y: 840, w: 110, h: 54, solid: true },
      { type: 'table', x: 1520, y: 110, w: 120, h: 56, solid: true }
    ],
    doors: [
      {
        id: 'd3_shortcut',
        x: 840, y: 700, w: 120, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.REQUIRES_FUSE,
        requiredItem: 'fuse',
        label: 'ISOLATION SHORTCUT DOOR'
      },
      {
        id: 'd3_security',
        x: 1220, y: 460, w: 24, h: 120,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_POWER,
        requiredPower: 75,
        label: 'WARD SECURITY GATE'
      },
      {
        id: 'd3_keycard',
        x: 1360, y: 300, w: 100, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.REQUIRES_KEYCARD,
        requiredItem: 'keycard',
        label: 'BREAKER CONTROL DOOR'
      }
    ],
    items: [
      { id: 'item3_clue1', type: 'clue', x: 130, y: 150, label: 'Patient Log #1', clueId: 'seq1', clueDetail: '1st: PULSE [CYAN]' },
      { id: 'item3_clue2', type: 'clue', x: 890, y: 265, label: 'Nurse Log #2', clueId: 'seq2', clueDetail: '2nd: SURGE [AMBER]' },
      { id: 'item3_fuse', type: 'fuse', x: 1130, y: 95, label: 'Junction Fuse' },
      { id: 'item3_batt', type: 'battery', x: 115, y: 940, label: 'Flashlight Cell' },
      { id: 'item3_clue3', type: 'clue', x: 1120, y: 930, label: 'Doctor Note #3', clueId: 'seq3', clueDetail: '3rd: CORE [VIOLET]' },
      { id: 'item3_key', type: 'keycard', x: 700, y: 785, label: 'Control Keycard' }
    ],
    terminals: [
      {
        id: 'clue3_brief',
        kind: 'clue_terminal',
        x: 270, y: 390, w: 46, h: 34,
        label: 'WARD LOCKDOWN TERMINAL',
        clueId: 'c3_warn',
        clueLabel: 'AVOID RED DECOY SWITCH',
        clueText: 'SECURITY LOCKDOWN: Search Ward 301, Ward 302 & South Isolation (check hidden bottom vent!) for the 3-Switch Sequence. Avoid the crimson decoy!'
      }
    ],
    generators: [],
    switches: [
      { id: 'sw3_pulse', x: 580, y: 435, label: 'PULSE', color: '#3ef3ff', sequenceGroup: 'ward3_seq', powerGrant: 25 },
      { id: 'sw3_static', x: 750, y: 435, label: 'STATIC', color: '#ff3e5e', sequenceGroup: 'ward3_seq', isDecoy: true },
      { id: 'sw3_surge', x: 920, y: 435, label: 'SURGE', color: '#ffb84d', sequenceGroup: 'ward3_seq', powerGrant: 25 },
      { id: 'sw3_core', x: 1090, y: 435, label: 'CORE', color: '#b07aff', sequenceGroup: 'ward3_seq', powerGrant: 25 },
      { id: 'sw3_master', x: 1580, y: 215, label: 'WARD MASTER BREAKER', color: '#2ee69d', powerGrant: 25 }
    ],
    sequencePuzzles: {
      ward3_seq: {
        order: ['sw3_pulse', 'sw3_surge', 'sw3_core'],
        unlocksDoorId: 'd3_security',
        successToast: 'CORRECT SEQUENCE — SECURITY DOOR ENERGIZED!'
      }
    },
    hazards: [
      { type: 'dark_zone', x: 24, y: 24, w: 576, h: 316 },
      { type: 'dark_zone', x: 24, y: 724, w: 536, h: 292 },
      {
        type: 'moving_orb',
        points: [{ x: 690, y: 175 }, { x: 1130, y: 175 }],
        speed: 170, radius: 20, pingPong: true, color: '#b07aff', damage: 20
      },
      { type: 'spark_zone', x: 930, y: 830, w: 90, h: 72, cycle: 3.8, warnDuration: 0.9, activeDuration: 1.2, damage: 20, phase: 0.8 },
      { type: 'laser', x1: 1325, y1: 324, x2: 1325, y2: 1016, cycle: 3.4, warnDuration: 0.85, onDuration: 1.3, damage: 25, phase: 0 },
      { type: 'laser', x1: 1515, y1: 324, x2: 1515, y2: 1016, cycle: 3.4, warnDuration: 0.85, onDuration: 1.3, damage: 25, phase: 1.7 },
      { type: 'falling_hazard', x: 1435, y: 580, radius: 46, cycle: 3.6, warnDuration: 1.3, activeDuration: 0.65, damage: 25, phase: 0.4 },
      { type: 'falling_hazard', x: 1620, y: 540, radius: 44, cycle: 3.6, warnDuration: 1.3, activeDuration: 0.65, damage: 25, phase: 2.1 }
    ],
    cables: [
      { points: [{ x: 580, y: 435 }, { x: 1090, y: 435 }, { x: 1220, y: 520 }], powerThreshold: 75 },
      { points: [{ x: 1580, y: 215 }, { x: 1645, y: 215 }, { x: 1645, y: 760 }], powerThreshold: 100 }
    ],
    lights: [
      { x: 150, y: 520, radius: 170, minPower: 0, flicker: true, color: '#b07aff' },
      { x: 830, y: 520, radius: 280, minPower: 25, flicker: false, color: '#9eeeff' },
      { x: 900, y: 180, radius: 250, minPower: 50, flicker: true, color: '#d5a8ff' },
      { x: 1480, y: 580, radius: 300, minPower: 75, flicker: false, color: '#8effeb' },
      { x: 1645, y: 760, radius: 300, minPower: 100, flicker: false, color: '#b8ffef' }
    ],
    zones: [
      { x: 220, y: 520, text: 'NURSE CHECK-IN' },
      { x: 310, y: 90, text: 'WARD 301' },
      { x: 910, y: 90, text: 'WARD 302' },
      { x: 290, y: 940, text: 'SOUTH VENTILATION' },
      { x: 910, y: 785, text: 'ISOLATION WING' },
      { x: 1480, y: 180, text: 'BREAKER CONTROL' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
