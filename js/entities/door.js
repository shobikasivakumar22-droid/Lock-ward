/* ==========================================================================
   LOCKED WARD — Door Entity
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { DOOR_STATES } = LW;
  const { lerp } = LW.utils;

  /** Interactive ward door supporting keycards, fuses, grid power, and timed airlocks. */
  class Door {
    constructor(cfg) {
      this.id = cfg.id;
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w;
      this.h = cfg.h;
      this.orientation = cfg.orientation || (cfg.w > cfg.h ? 'horizontal' : 'vertical');
      this.state = cfg.state || DOOR_STATES.LOCKED;
      this.requiredItem = cfg.requiredItem || null;
      this.requiredPower = cfg.requiredPower || 0;
      this.linkedId = cfg.linkedId || null;
      this.autoOpenOnPower = Boolean(cfg.autoOpenOnPower);
      this.label = cfg.label || 'SECURITY DOOR';

      this.openProgress = this.state === DOOR_STATES.UNLOCKED ? 1 : 0;
      this.timedOpen = false;
      this.timedRemaining = 0;
      this.timedCycle = cfg.timedCycle || { open: 4.5, closed: 2.3, phase: 0 };
      this.timedOverride = false;
      this.justUnlockedTimer = 0;
    }

    getCenter() {
      return { x: this.x + this.w * 0.5, y: this.y + this.h * 0.5 };
    }

    /** Return true once the sliding door panel has opened far enough to walk through. */
    isPassable() {
      return this.openProgress > 0.72;
    }

    /** Check whether the player's inventory and grid power satisfy unlock rules. */
    canUnlock(inventory, power) {
      if (this.state === DOOR_STATES.UNLOCKED) return true;
      if (this.state === DOOR_STATES.TIMED) return false;
      if (this.state === DOOR_STATES.REQUIRES_POWER) {
        if (power < this.requiredPower) return false;
        if (this.requiredItem && !inventory.hasItem(this.requiredItem)) return false;
        return true;
      }
      if (this.state === DOOR_STATES.REQUIRES_KEYCARD) {
        const powerOk = this.requiredPower ? power >= this.requiredPower : true;
        return powerOk && inventory.hasItem(this.requiredItem || 'keycard');
      }
      if (this.state === DOOR_STATES.REQUIRES_FUSE) {
        return !this.linkedId && inventory.hasItem(this.requiredItem || 'fuse');
      }
      if (this.state === DOOR_STATES.LOCKED) {
        if (this.requiredItem && inventory.hasItem(this.requiredItem)) {
          return this.requiredPower ? power >= this.requiredPower : true;
        }
        return false;
      }
      return false;
    }

    getPrompt(inventory, power) {
      if (this.state === DOOR_STATES.UNLOCKED) return null;
      if (this.state === DOOR_STATES.TIMED) {
        const timerHint = this.timedRemaining > 0 ? ` (${this.timedRemaining.toFixed(1)}s)` : '';
        return {
          title: this.timedOpen ? `TIMED AIRLOCK OPEN${timerHint}` : `DOOR LOCKED${timerHint}`,
          sub: 'TIMED CYCLE — MOVE WHEN GREEN',
          canAction: false
        };
      }
      if (this.canUnlock(inventory, power)) {
        return {
          title: 'PRESS E TO UNLOCK',
          sub: this.label,
          canAction: true
        };
      }
      let reason = 'DOOR LOCKED';
      if (this.state === DOOR_STATES.REQUIRES_FUSE) {
        reason = this.linkedId ? 'POWER VIA FUSE BOX' : 'REQUIRES FUSE';
      } else if (this.state === DOOR_STATES.REQUIRES_KEYCARD) {
        reason = this.requiredPower && power < this.requiredPower
          ? `REQUIRES KEYCARD & ${this.requiredPower}% POWER`
          : 'REQUIRES KEYCARD';
      } else if (this.state === DOOR_STATES.REQUIRES_POWER) {
        reason = `REQUIRES POWER (${this.requiredPower}%)`;
      }
      return {
        title: 'DOOR LOCKED',
        sub: reason,
        canAction: false
      };
    }

    /** Unlock the door immediately, consuming a direct fuse requirement if applicable. */
    unlock(inventory) {
      if (this.state === DOOR_STATES.UNLOCKED) return false;
      if (this.requiredItem && (this.state === DOOR_STATES.REQUIRES_FUSE || this.state === DOOR_STATES.LOCKED)) {
        // Keycards remain in inventory as clearance badges; fuses get consumed
        if (this.requiredItem === 'fuse') {
          inventory.consumeItem('fuse', 1);
        }
      }
      this.state = DOOR_STATES.UNLOCKED;
      this.justUnlockedTimer = 2.0;
      return true;
    }

    /** Advance door animation and timed airlock cycles; return true if auto-unlocked by power. */
    update(dt, time, power) {
      if (this.justUnlockedTimer > 0) {
        this.justUnlockedTimer = Math.max(0, this.justUnlockedTimer - dt);
      }

      let autoUnlocked = false;
      if (this.autoOpenOnPower && this.state === DOOR_STATES.REQUIRES_POWER && power >= this.requiredPower) {
        this.state = DOOR_STATES.UNLOCKED;
        this.justUnlockedTimer = 2.5;
        autoUnlocked = true;
      }

      let targetOpen = 0;
      if (this.state === DOOR_STATES.UNLOCKED) {
        targetOpen = 1;
      } else if (this.state === DOOR_STATES.TIMED) {
        if (this.timedOverride) {
          this.timedOpen = true;
          this.timedRemaining = 0;
        } else {
          const total = this.timedCycle.open + this.timedCycle.closed;
          const raw = time + (this.timedCycle.phase || 0);
          const phase = ((raw % total) + total) % total;
          this.timedOpen = phase < this.timedCycle.open;
          this.timedRemaining = this.timedOpen
            ? this.timedCycle.open - phase
            : total - phase;
        }
        targetOpen = this.timedOpen ? 1 : 0;
      }
      this.openProgress = lerp(this.openProgress, targetOpen, Math.min(1, dt * 8));
      return autoUnlocked;
    }
  }

  LW.Door = Door;
})(typeof window !== 'undefined' ? window : globalThis);
