/* ==========================================================================
   LOCKED WARD — Shared Constants & Enumerations
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});

  LW.LOGICAL_WIDTH = 1280;
  LW.LOGICAL_HEIGHT = 720;

  LW.GAME_STATES = {
    MENU: 'MENU',
    INTRO: 'INTRO',
    LEVEL_SELECT: 'LEVEL_SELECT',
    HOW_TO_PLAY: 'HOW_TO_PLAY',
    SETTINGS: 'SETTINGS',
    PLAYING: 'PLAYING',
    PUZZLE: 'PUZZLE',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
  };

  LW.DOOR_STATES = {
    LOCKED: 'LOCKED',
    REQUIRES_FUSE: 'REQUIRES_FUSE',
    REQUIRES_POWER: 'REQUIRES_POWER',
    REQUIRES_KEYCARD: 'REQUIRES_KEYCARD',
    TIMED: 'TIMED',
    UNLOCKED: 'UNLOCKED'
  };

  LW.ITEM_META = {
    fuse: { label: 'Fuse', icon: '\u26A1', color: '#ffb84d' },
    keycard: { label: 'Keycard', icon: '\uD83D\uDCB3', color: '#3ef3ff' },
    battery: { label: 'Battery', icon: '\uD83D\uDD0B', color: '#2ee69d' },
    generator_handle: { label: 'Gen Handle', icon: '\uD83D\uDD27', color: '#ff944d' },
    component: { label: 'Component', icon: '\uD83D\uDD0C', color: '#61d4ff' },
    access_code: { label: 'Access Code', icon: '\uD83D\uDD22', color: '#b07aff' }
  };
})(typeof window !== 'undefined' ? window : globalThis);
