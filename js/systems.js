/* ==========================================================================
   LOCKED WARD — Inventory & PowerSystem
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { clamp, lerp } = LW.utils;

  /** Tracks collected ward items and discovered log clues for the current level. */
  class Inventory {
    constructor() {
      this.items = new Map();
      this.clues = [];
    }

    /** Add `count` units of an item type (ignoring standalone clue pickups). */
    addItem(type, count = 1) {
      if (type === 'clue') return;
      const prev = this.items.get(type) || 0;
      this.items.set(type, prev + count);
    }

    hasItem(type, count = 1) {
      return (this.items.get(type) || 0) >= count;
    }

    /** Remove `count` units if present; return false when insufficient. */
    consumeItem(type, count = 1) {
      const cur = this.items.get(type) || 0;
      if (cur < count) return false;
      const next = cur - count;
      if (next <= 0) this.items.delete(type);
      else this.items.set(type, next);
      return true;
    }

    getCount(type) {
      return this.items.get(type) || 0;
    }

    /** Record a unique clue entry if its ID has not already been logged. */
    addClue(id, label, detail) {
      if (this.clues.some((c) => c.id === id)) return;
      this.clues.push({ id, label, detail });
    }
  }

  /** Manages grid power restoration (0–100%), smoothing display transitions and surge flash. */
  class PowerSystem {
    constructor(initialPower = 0) {
      this.power = clamp(initialPower, 0, 100);
      this.displayPower = this.power;
      this.surgeFlash = 0;
    }

    /** Increase or decrease grid power within `[0, 100]` and return actual delta applied. */
    addPower(delta) {
      const prev = this.power;
      this.power = clamp(this.power + delta, 0, 100);
      if (this.power > prev) {
        this.surgeFlash = 1.0;
      }
      return this.power - prev;
    }

    update(dt) {
      this.displayPower = lerp(this.displayPower, this.power, Math.min(1, dt * 6));
      if (this.surgeFlash > 0) {
        this.surgeFlash = Math.max(0, this.surgeFlash - dt * 1.4);
      }
    }
  }

  LW.Inventory = Inventory;
  LW.PowerSystem = PowerSystem;
})(typeof window !== 'undefined' ? window : globalThis);
