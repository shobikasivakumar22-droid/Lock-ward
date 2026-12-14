/* ==========================================================================
   LOCKED WARD — HUD Controller
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { ITEM_META } = LW;
  const { clamp, formatTime } = LW.utils;

  class HUD {
    constructor() {
      this.overlay = document.getElementById('hudOverlay');
      this.tensionOverlay = document.getElementById('tensionOverlay');
      this.levelBadge = document.getElementById('hudLevelBadge');
      this.levelName = document.getElementById('hudLevelName');
      this.objectiveEl = document.getElementById('hudObjective');
      this.cluesEl = document.getElementById('hudClues');
      this.powerPercent = document.getElementById('hudPowerPercent');
      this.powerFill = document.getElementById('hudPowerFill');
      this.timerLabel = document.getElementById('hudTimerLabel');
      this.timerEl = document.getElementById('hudTimer');
      this.batteryFill = document.getElementById('hudBatteryFill');
      this.batteryText = document.getElementById('hudBatteryText');
      this.healthValue = document.getElementById('hudHealthValue');
      this.healthFill = document.getElementById('hudHealthFill');
      this.inventoryEl = document.getElementById('hudInventory');
      this.toastContainer = document.getElementById('toastContainer');
      this.lastInvHash = '';
      this.lastClueHash = '';
      this.lastPower = -1;
      this.lastHealth = -1;
      this.lastObjective = '';
      this.lastTimeStr = '';
      this.pulseTimers = new WeakMap();
    }

    triggerValuePulse(el, cls = 'hud-changed') {
      if (!el) return;
      el.classList.add(cls);
      const prev = this.pulseTimers.get(el);
      if (prev) window.clearTimeout(prev);
      this.pulseTimers.set(el, window.setTimeout(() => {
        el.classList.remove(cls);
      }, 420));
    }

    show() {
      this.overlay.classList.remove('hidden');
    }

    hide() {
      this.overlay.classList.add('hidden');
      this.overlay.classList.remove('danger-high');
      if (this.tensionOverlay) {
        this.tensionOverlay.style.opacity = '0';
      }
    }

    toast(message, kind = 'info') {
      const el = document.createElement('div');
      el.className = 'toast' + (kind !== 'info' ? ` toast-${kind}` : '');
      el.textContent = message;
      this.toastContainer.appendChild(el);
      window.setTimeout(() => {
        el.remove();
      }, 2600);
    }

    update(game) {
      const { level, player, powerSystem, inventory, timerSeconds } = game;
      const tension = game.dangerTension || 0;
      this.levelBadge.textContent = `LEVEL ${level.id}`;
      this.levelName.textContent = level.name;

      if (this.lastObjective !== game.currentObjective) {
        this.lastObjective = game.currentObjective;
        this.objectiveEl.textContent = game.currentObjective;
        this.triggerValuePulse(this.objectiveEl);
      }

      const pRounded = Math.round(powerSystem.power);
      if (this.lastPower !== pRounded) {
        if (this.lastPower !== -1) this.triggerValuePulse(this.powerPercent);
        this.lastPower = pRounded;
      }
      this.powerPercent.textContent = `${pRounded}%`;
      this.powerFill.style.width = `${clamp(powerSystem.displayPower, 0, 100)}%`;

      const isCountdown = Boolean(level.cfg.countdown);
      this.timerLabel.textContent = isCountdown ? 'TIME LEFT' : 'TIME';
      const displayTime = isCountdown ? Math.max(0, level.cfg.countdown - timerSeconds) : timerSeconds;
      const timeStr = formatTime(displayTime);
      if (this.lastTimeStr !== timeStr) {
        this.lastTimeStr = timeStr;
        this.timerEl.textContent = timeStr;
      }
      this.timerEl.classList.toggle('urgent', isCountdown && displayTime <= 45 && powerSystem.power < 100);

      const bat = Math.round(player.battery);
      const lowBat = player.flashlightOn && bat <= 20;
      this.batteryFill.style.width = `${bat}%`;
      this.batteryFill.classList.toggle('low', lowBat);
      this.batteryText.textContent = player.flashlightOn ? `${bat}%` : 'OFF';
      this.batteryText.classList.toggle('low', lowBat);

      const hp = Math.round(player.health);
      if (this.lastHealth !== hp) {
        if (this.lastHealth !== -1) this.triggerValuePulse(this.healthValue);
        this.lastHealth = hp;
      }
      this.healthValue.textContent = String(hp);
      this.healthFill.style.width = `${hp}%`;
      this.healthFill.classList.toggle('low', hp <= 30);

      // Update danger tension HUD state smoothly
      this.overlay.classList.toggle('danger-high', tension > 0.42 || hp <= 30);
      if (this.tensionOverlay) {
        const edgeOpacity = clamp(Math.max(tension * 0.85, player.damageFlash * 0.9), 0, 0.92);
        this.tensionOverlay.style.opacity = edgeOpacity.toFixed(3);
      }

      // Update inventory DOM only when changed
      const invEntries = Array.from(inventory.items.entries());
      const invHash = JSON.stringify(invEntries);
      if (invHash !== this.lastInvHash) {
        this.lastInvHash = invHash;
        this.inventoryEl.innerHTML = '';
        if (invEntries.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'inv-empty';
          empty.textContent = 'No items carried';
          this.inventoryEl.appendChild(empty);
        } else {
          for (const [type, count] of invEntries) {
            const meta = ITEM_META[type] || { icon: '\u2726', label: type };
            const slot = document.createElement('div');
            slot.className = 'inv-slot';

            const iconSpan = document.createElement('span');
            iconSpan.className = 'inv-icon';
            iconSpan.textContent = meta.icon;
            slot.appendChild(iconSpan);

            const labelSpan = document.createElement('span');
            labelSpan.className = 'inv-label';
            labelSpan.textContent = meta.label;
            slot.appendChild(labelSpan);

            if (count > 1) {
              const countSpan = document.createElement('span');
              countSpan.className = 'inv-count';
              countSpan.textContent = `x${count}`;
              slot.appendChild(countSpan);
            }
            this.inventoryEl.appendChild(slot);
          }
        }
      }

      // Update clues strip only when changed
      const clueHash = JSON.stringify(inventory.clues.map((c) => c.id));
      if (clueHash !== this.lastClueHash) {
        this.lastClueHash = clueHash;
        this.cluesEl.innerHTML = '';
        if (inventory.clues.length === 0) {
          this.cluesEl.classList.add('hidden');
        } else {
          this.cluesEl.classList.remove('hidden');
          inventory.clues.forEach((c) => {
            const chip = document.createElement('span');
            chip.className = 'hud-clue-chip';
            chip.textContent = c.detail;
            this.cluesEl.appendChild(chip);
          });
        }
      }
    }
  }

  LW.HUD = HUD;
})(typeof window !== 'undefined' ? window : globalThis);
