/* ==========================================================================
   LOCKED WARD — Interactable World Entities (Switch, Generator, Terminal, ItemPickup)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { ITEM_META } = LW;

  /** Wall switch or sequence node that can grant power, clues, or unlock doors. */
  class Switch {
    constructor(cfg) {
      this.id = cfg.id;
      this.x = cfg.x;
      this.y = cfg.y;
      this.radius = cfg.radius || 22;
      this.label = cfg.label || 'SWITCH';
      this.color = cfg.color || '#3ef3ff';
      this.activated = false;
      this.isDecoy = Boolean(cfg.isDecoy);
      this.sequenceGroup = cfg.sequenceGroup || null;
      this.powerGrant = cfg.powerGrant || 0;
      this.opensDoorId = cfg.opensDoorId || null;
      this.overrideTimedDoorId = cfg.overrideTimedDoorId || null;
      this.requiresPower = cfg.requiresPower || 0;
      this.requiresItem = cfg.requiresItem || null;
      this.clueNote = cfg.clueNote || null;
    }
  }

  /** Emergency backup generator requiring parts or a circuit puzzle to start. */
  class Generator {
    constructor(cfg) {
      this.id = cfg.id;
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w || 84;
      this.h = cfg.h || 62;
      this.label = cfg.label || 'EMERGENCY GENERATOR';
      this.active = false;
      this.powerGrant = cfg.powerGrant || 50;
      this.requiresItem = cfg.requiresItem || null;
      this.requiresCount = cfg.requiresCount || 1;
      this.requiresSecondItem = cfg.requiresSecondItem || null;
      this.requiresSecondCount = cfg.requiresSecondCount || 1;
      this.puzzleConfig = cfg.puzzleConfig || null;
      this.unlocksDoorId = cfg.unlocksDoorId || null;
      this.spinAngle = 0;
    }

    /** Return the world-space center coordinates of the generator footprint. */
    getCenter() {
      return { x: this.x + this.w * 0.5, y: this.y + this.h * 0.5 };
    }

    /** Advance turbine rotor spin animation while the generator is active. */
    update(dt) {
      if (this.active) {
        this.spinAngle = (this.spinAngle + dt * 7.5) % (Math.PI * 2);
      }
    }
  }

  /** Interactive fuse box, circuit panel, or lore clue terminal. */
  class Terminal {
    constructor(cfg) {
      this.id = cfg.id;
      this.kind = cfg.kind || 'panel'; // 'fuse_box' | 'panel' | 'clue_terminal'
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w || 46;
      this.h = cfg.h || 34;
      this.label = cfg.label || 'ELECTRICAL PANEL';
      this.solved = false;
      this.powerGrant = cfg.powerGrant || 0;
      this.requiresItem = cfg.requiresItem || null;
      this.requiresCount = cfg.requiresCount || 1;
      this.consumeOnSolve = Boolean(cfg.consumeOnSolve);
      this.unlocksDoorId = cfg.unlocksDoorId || null;
      this.puzzleConfig = cfg.puzzleConfig || null;
      this.clueText = cfg.clueText || null;
      this.clueId = cfg.clueId || null;
      this.clueLabel = cfg.clueLabel || null;
    }

    getCenter() {
      return { x: this.x + this.w * 0.5, y: this.y + this.h * 0.5 };
    }
  }

  /** Collectible world pickup such as a fuse, keycard, medkit, battery, or clue log. */
  class ItemPickup {
    constructor(cfg) {
      this.id = cfg.id;
      this.type = cfg.type;
      this.x = cfg.x;
      this.y = cfg.y;
      this.count = cfg.count || 1;
      this.label = cfg.label || (ITEM_META[cfg.type] ? ITEM_META[cfg.type].label : 'Item');
      this.clueId = cfg.clueId || null;
      this.clueDetail = cfg.clueDetail || null;
      this.collected = false;
      this.bobOffset = Math.random() * Math.PI * 2;
    }
  }

  LW.Switch = Switch;
  LW.Generator = Generator;
  LW.Terminal = Terminal;
  LW.ItemPickup = ItemPickup;
})(typeof window !== 'undefined' ? window : globalThis);
