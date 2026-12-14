/* ==========================================================================
   LOCKED WARD — Level 4 Configuration: Basement Power Core
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { DOOR_STATES } = LW;
  LW.LEVEL_CONFIGS = LW.LEVEL_CONFIGS || [];

  LW.LEVEL_CONFIGS.push({
    id: 4,
    name: 'BASEMENT POWER CORE',
    difficulty: 'VERY HARD',
    initialObjective: 'Find Fuse & Generator Handle in North Boiler Maze, then power the Sub-Core.',
    parTime: 185,
    countdown: 270,
    ambientDarkness: 0.80,
    themeAccent: '#ff7847',
    mapWidth: 1920,
    mapHeight: 1160,
    playerStart: { x: 140, y: 580 },
    exit: { x: 1840, y: 580, radius: 34, requiredPower: 100, label: 'FREIGHT ELEVATOR' },
    walls: [
      { x: 0, y: 0, w: 1920, h: 24 },
      { x: 0, y: 1136, w: 1920, h: 24 },
      { x: 0, y: 0, w: 24, h: 1160 },
      { x: 1896, y: 0, w: 24, h: 1160 },
      // Freight Arrival x=360 (doorway y: 520..640)
      { x: 360, y: 420, w: 24, h: 100 },
      { x: 360, y: 640, w: 24, h: 124 },
      // North Boiler divider y=420 (open west x: 460..580; open east x: 1040..1160)
      { x: 24, y: 420, w: 436, h: 24 },
      { x: 580, y: 420, w: 460, h: 24 },
      { x: 1160, y: 420, w: 124, h: 24 },
      // Boiler Maze baffles
      { x: 270, y: 24, w: 24, h: 260 },
      { x: 560, y: 160, w: 24, h: 260 },
      { x: 840, y: 24, w: 24, h: 260 },
      // South Conduit divider y=740 (open west x: 440..560; timed east door x: 960..1080)
      { x: 24, y: 740, w: 416, h: 24 },
      { x: 560, y: 740, w: 400, h: 24 },
      { x: 1080, y: 740, w: 204, h: 24 },
      // South Vault divider x=680 (Vault door y: 860..980)
      { x: 680, y: 764, w: 24, h: 96 },
      { x: 680, y: 980, w: 24, h: 156 },
      // East Core Chamber divider x=1260 (Keycard door y: 520..640)
      { x: 1260, y: 24, w: 24, h: 496 },
      { x: 1260, y: 640, w: 24, h: 496 },
      // Exit Gate divider x=1750 (Power door y: 520..640)
      { x: 1750, y: 24, w: 24, h: 496 },
      { x: 1750, y: 640, w: 24, h: 496 }
    ],
    furniture: [
      { type: 'pillar', x: 635, y: 485, w: 72, h: 72, solid: true },
      { type: 'pillar', x: 920, y: 605, w: 72, h: 72, solid: true },
      { type: 'cabinet', x: 75, y: 440, w: 120, h: 36, solid: true },
      { type: 'rubble', x: 350, y: 920, w: 96, h: 64, solid: true },
      { type: 'pillar', x: 1380, y: 310, w: 70, h: 70, solid: true },
      { type: 'pillar', x: 1380, y: 780, w: 70, h: 70, solid: true }
    ],
    doors: [
      {
        id: 'd4_timed',
        x: 960, y: 740, w: 120, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.TIMED,
        timedCycle: { open: 4.0, closed: 2.4, phase: 1.0 },
        label: 'CONDUIT BULKHEAD'
      },
      {
        id: 'd4_vault',
        x: 680, y: 860, w: 24, h: 120,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_FUSE,
        linkedId: 'fuse_box_4',
        label: 'KEYCARD VAULT GATE'
      },
      {
        id: 'd4_core_door',
        x: 1260, y: 520, w: 24, h: 120,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_KEYCARD,
        requiredItem: 'keycard',
        requiredPower: 25,
        label: 'POWER CORE CHAMBER'
      },
      {
        id: 'd4_exit_gate',
        x: 1750, y: 520, w: 24, h: 120,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_POWER,
        requiredPower: 100,
        label: 'FREIGHT EXIT BLAST DOOR'
      }
    ],
    items: [
      { id: 'item4_fuse', type: 'fuse', x: 115, y: 120, label: 'Core Fuse' },
      { id: 'item4_batt1', type: 'battery', x: 690, y: 105, label: 'Flashlight Cell' },
      { id: 'item4_handle', type: 'generator_handle', x: 1155, y: 115, label: 'Generator Handle' },
      { id: 'item4_key', type: 'keycard', x: 1140, y: 960, label: 'Core Keycard' },
      { id: 'item4_batt2', type: 'battery', x: 860, y: 1045, label: 'Reserve Battery' }
    ],
    terminals: [
      {
        id: 'fuse_box_4',
        kind: 'fuse_box',
        x: 195, y: 960, w: 52, h: 36,
        label: 'SUB-CORE FUSE BOX',
        requiresItem: 'fuse',
        consumeOnSolve: true,
        powerGrant: 25,
        unlocksDoorId: 'd4_vault',
        puzzleConfig: {
          type: 'fuse_breaker',
          title: 'SUB-CORE JUNCTION',
          instructions: 'Insert Core Fuse and balance breakers to exactly 65A.',
          requiresFuse: true,
          targetLoad: 65,
          breakers: [
            { label: 'COOLANT', amps: 25 },
            { label: 'VAULT', amps: 40 },
            { label: 'PUMP', amps: 15 }
          ]
        }
      }
    ],
    generators: [
      {
        id: 'gen_4',
        x: 1520, y: 545, w: 94, h: 72,
        label: 'BASEMENT POWER CORE',
        requiresItem: 'generator_handle',
        requiresCount: 1,
        powerGrant: 75,
        puzzleConfig: {
          type: 'generator_sync',
          title: 'BASEMENT CORE SYNCHRONIZER',
          instructions: 'Press SPACE or LOCK PHASE when each bar aligns with the green target zone!',
          columns: 3,
          baseSpeed: 2.6,
          minZone: 34,
          maxZone: 66
        }
      }
    ],
    switches: [
      {
        id: 'sw4_bulkhead_override',
        x: 840, y: 805,
        label: 'BULKHEAD OVERRIDE',
        color: '#2ee69d',
        overrideTimedDoorId: 'd4_timed'
      }
    ],
    hazards: [
      {
        type: 'moving_orb',
        points: [{ x: 510, y: 465 }, { x: 510, y: 695 }],
        speed: 205, radius: 20, pingPong: true, color: '#ff7847', damage: 25
      },
      {
        type: 'moving_orb',
        points: [{ x: 810, y: 695 }, { x: 810, y: 465 }],
        speed: 215, radius: 20, pingPong: true, color: '#ff3e5e', damage: 25
      },
      { type: 'laser', x1: 294, y1: 185, x2: 560, y2: 185, cycle: 3.0, warnDuration: 0.8, onDuration: 1.2, damage: 25, phase: 0.3 },
      { type: 'laser', x1: 864, y1: 185, x2: 1260, y2: 185, cycle: 3.0, warnDuration: 0.8, onDuration: 1.2, damage: 25, phase: 1.8 },
      { type: 'dark_zone', x: 24, y: 764, w: 656, h: 372 },
      { type: 'spark_zone', x: 250, y: 845, w: 80, h: 68, cycle: 3.4, warnDuration: 0.9, activeDuration: 1.2, damage: 25, phase: 0.5 },
      { type: 'falling_hazard', x: 525, y: 985, radius: 46, cycle: 3.4, warnDuration: 1.25, activeDuration: 0.65, damage: 25, phase: 1.2 },
      {
        type: 'moving_orb',
        points: [{ x: 1410, y: 420 }, { x: 1690, y: 420 }, { x: 1690, y: 740 }, { x: 1410, y: 740 }],
        speed: 225, radius: 22, pingPong: false, color: '#3ef3ff', damage: 25
      },
      { type: 'laser', x1: 1490, y1: 24, x2: 1490, y2: 330, cycle: 3.2, warnDuration: 0.8, onDuration: 1.2, damage: 25, phase: 0.9 }
    ],
    cables: [
      { points: [{ x: 220, y: 978 }, { x: 680, y: 920 }], powerThreshold: 25 },
      { points: [{ x: 1567, y: 581 }, { x: 1750, y: 581 }], powerThreshold: 100 }
    ],
    lights: [
      { x: 140, y: 580, radius: 180, minPower: 0, flicker: true, color: '#ff6c47' },
      { x: 510, y: 890, radius: 250, minPower: 25, flicker: true, color: '#ffd080' },
      { x: 760, y: 580, radius: 280, minPower: 50, flicker: false, color: '#8eeeff' },
      { x: 1565, y: 580, radius: 380, minPower: 100, flicker: false, color: '#a8fff2' },
      { x: 1840, y: 580, radius: 260, minPower: 100, flicker: false, color: '#b4ffec' }
    ],
    zones: [
      { x: 190, y: 580, text: 'FREIGHT ARRIVAL' },
      { x: 430, y: 85, text: 'BOILER MAZE' },
      { x: 350, y: 810, text: 'SUB-CORE VAULT' },
      { x: 960, y: 870, text: 'CONDUIT ANNEX' },
      { x: 1520, y: 465, text: 'POWER CORE CHAMBER' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
