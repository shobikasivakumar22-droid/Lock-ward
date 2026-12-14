/* ==========================================================================
   LOCKED WARD — Level 1 Configuration: Emergency Wing
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { DOOR_STATES } = LW;
  LW.LEVEL_CONFIGS = LW.LEVEL_CONFIGS || [];

  LW.LEVEL_CONFIGS.push({
    id: 1,
    name: 'EMERGENCY WING',
    difficulty: 'STANDARD',
    initialObjective: 'Search North Storage for the Emergency Fuse.',
    parTime: 90,
    countdown: null,
    ambientDarkness: 0.68,
    themeAccent: '#3ef3ff',
    mapWidth: 1440,
    mapHeight: 840,
    playerStart: { x: 160, y: 410 },
    exit: { x: 1345, y: 420, radius: 34, requiredPower: 100, label: 'EMERGENCY LIFT' },
    walls: [
      // Outer boundary
      { x: 0, y: 0, w: 1440, h: 24 },
      { x: 0, y: 816, w: 1440, h: 24 },
      { x: 0, y: 0, w: 24, h: 840 },
      { x: 1416, y: 0, w: 24, h: 840 },
      // Triage divider x=440 (archway y: 340..480)
      { x: 440, y: 24, w: 24, h: 316 },
      { x: 440, y: 480, w: 24, h: 336 },
      // North Storage divider y=310 (doorway x: 660..780)
      { x: 464, y: 310, w: 196, h: 24 },
      { x: 780, y: 310, w: 200, h: 24 },
      // Generator Bay divider y=506 (doorway x: 660..780)
      { x: 464, y: 506, w: 196, h: 24 },
      { x: 780, y: 506, w: 200, h: 24 },
      // East Security divider x=980 (doorway y: 350..490)
      { x: 980, y: 24, w: 24, h: 326 },
      { x: 980, y: 490, w: 24, h: 326 }
    ],
    furniture: [
      { type: 'bed', x: 70, y: 110, w: 110, h: 56, solid: true },
      { type: 'monitor', x: 192, y: 116, w: 34, h: 34, solid: true },
      { type: 'bed', x: 70, y: 620, w: 110, h: 56, solid: true },
      { type: 'monitor', x: 192, y: 626, w: 34, h: 34, solid: true },
      { type: 'desk', x: 280, y: 80, w: 110, h: 46, solid: true },
      { type: 'cabinet', x: 495, y: 40, w: 115, h: 34, solid: true },
      { type: 'cabinet', x: 810, y: 40, w: 120, h: 34, solid: true },
      { type: 'rubble', x: 520, y: 685, w: 80, h: 58, solid: true },
      { type: 'rubble', x: 1140, y: 345, w: 58, h: 150, solid: true }
    ],
    doors: [
      {
        id: 'd1_gen',
        x: 660, y: 506, w: 120, h: 24,
        orientation: 'horizontal',
        state: DOOR_STATES.REQUIRES_FUSE,
        requiredItem: 'fuse',
        linkedId: 'fuse_box_1',
        label: 'GENERATOR BAY DOOR'
      },
      {
        id: 'd1_exit_gate',
        x: 980, y: 350, w: 24, h: 140,
        orientation: 'vertical',
        state: DOOR_STATES.REQUIRES_POWER,
        requiredPower: 100,
        label: 'EAST SECURITY DOOR'
      }
    ],
    items: [
      { id: 'item1_fuse', type: 'fuse', x: 870, y: 155, label: 'Emergency Fuse' },
      { id: 'item1_batt', type: 'battery', x: 545, y: 155, label: 'Flashlight Cell' }
    ],
    terminals: [
      {
        id: 'clue1_triage',
        kind: 'clue_terminal',
        x: 295, y: 245, w: 46, h: 34,
        label: 'EMERGENCY LOG',
        clueId: 'c1_guide',
        clueLabel: 'LOG: FUSE IN NORTH STORAGE',
        clueText: 'EMERGENCY NOTE: Grab the FUSE in North Storage, slot it in the Fuse Box, then crank the Generator!'
      },
      {
        id: 'fuse_box_1',
        kind: 'fuse_box',
        x: 560, y: 464, w: 50, h: 34,
        label: 'WARD FUSE BOX',
        requiresItem: 'fuse',
        consumeOnSolve: true,
        powerGrant: 40,
        unlocksDoorId: 'd1_gen',
        puzzleConfig: {
          type: 'fuse_breaker',
          title: 'EMERGENCY FUSE BOX',
          instructions: 'Insert the Emergency Fuse and flip breakers totaling 50A.',
          requiresFuse: true,
          targetLoad: 50,
          breakers: [
            { label: 'LIGHTS A', amps: 20 },
            { label: 'SUB-BUS', amps: 30 },
            { label: 'AUX FAN', amps: 15 }
          ]
        }
      }
    ],
    generators: [
      {
        id: 'gen_1',
        x: 810, y: 650, w: 88, h: 66,
        label: 'EMERGENCY GENERATOR',
        powerGrant: 60
      }
    ],
    switches: [],
    hazards: [
      { type: 'spark_zone', x: 675, y: 150, w: 85, h: 68, cycle: 4.2, warnDuration: 1.1, activeDuration: 1.2, damage: 20, phase: 0 },
      { type: 'spark_zone', x: 1135, y: 170, w: 72, h: 72, cycle: 3.8, warnDuration: 1.0, activeDuration: 1.3, damage: 20, phase: 1.0 },
      { type: 'spark_zone', x: 1135, y: 585, w: 72, h: 72, cycle: 3.8, warnDuration: 1.0, activeDuration: 1.3, damage: 20, phase: 2.7 }
    ],
    cables: [
      { points: [{ x: 585, y: 482 }, { x: 660, y: 518 }], powerThreshold: 40 },
      { points: [{ x: 854, y: 682 }, { x: 920, y: 682 }, { x: 920, y: 420 }, { x: 980, y: 420 }], powerThreshold: 100 }
    ],
    lights: [
      { x: 160, y: 410, radius: 220, minPower: 0, flicker: false, color: '#ff7084' },
      { x: 318, y: 262, radius: 175, minPower: 0, flicker: true, color: '#b07aff' },
      { x: 720, y: 170, radius: 220, minPower: 40, flicker: true, color: '#8eeeff' },
      { x: 720, y: 420, radius: 240, minPower: 40, flicker: false, color: '#9cf6ff' },
      { x: 720, y: 670, radius: 240, minPower: 100, flicker: false, color: '#a8f9ff' },
      { x: 1220, y: 420, radius: 280, minPower: 100, flicker: false, color: '#b4ffec' }
    ],
    zones: [
      { x: 230, y: 420, text: 'TRIAGE BAY' },
      { x: 720, y: 80, text: 'NORTH STORAGE' },
      { x: 720, y: 410, text: 'CENTRAL HALL' },
      { x: 720, y: 585, text: 'GENERATOR BAY' },
      { x: 1210, y: 110, text: 'EAST LIFT CORRIDOR' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
