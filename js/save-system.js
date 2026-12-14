/* ==========================================================================
   LOCKED WARD — SaveSystem (localStorage Persistence)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { clamp } = LW.utils;

  class SaveSystem {
    constructor(storageKey = 'locked_ward_save_v1') {
      this.storageKey = storageKey;
      this.data = this.load();
    }

    getDefaultData() {
      return {
        unlockedLevel: 1,
        completedLevels: [],
        bestScores: {},
        bestTimes: {},
        settings: {
          soundEnabled: true,
          musicEnabled: true,
          effectsEnabled: true,
          screenShakeEnabled: true
        }
      };
    }

    load() {
      const defaults = this.getDefaultData();
      try {
        const storage = root.localStorage;
        if (!storage) return defaults;
        const raw = storage.getItem(this.storageKey);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return defaults;

        const completedSet = new Set();
        if (Array.isArray(parsed.completedLevels)) {
          for (const lvl of parsed.completedLevels) {
            const num = Number(lvl);
            if (Number.isInteger(num) && num >= 1 && num <= 5) {
              completedSet.add(num);
            }
          }
        }

        const sanitizeNumberMap = (src) => {
          const out = {};
          if (!src || typeof src !== 'object') return out;
          for (const [k, v] of Object.entries(src)) {
            const n = Number(v);
            if (Number.isFinite(n) && n >= 0) {
              out[k] = n;
            }
          }
          return out;
        };

        const rawSettings = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
        const settings = { ...defaults.settings };
        for (const key of Object.keys(defaults.settings)) {
          if (typeof rawSettings[key] === 'boolean') {
            settings[key] = rawSettings[key];
          }
        }

        const unlockedRaw = Number(parsed.unlockedLevel);
        return {
          unlockedLevel: Number.isInteger(unlockedRaw) ? clamp(unlockedRaw, 1, 5) : 1,
          completedLevels: Array.from(completedSet).sort((a, b) => a - b),
          bestScores: sanitizeNumberMap(parsed.bestScores),
          bestTimes: sanitizeNumberMap(parsed.bestTimes),
          settings
        };
      } catch (_err) {
        return defaults;
      }
    }

    save() {
      try {
        if (root.localStorage) {
          root.localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        }
      } catch (_err) {
        // Ignore storage quota / private mode failures cleanly
      }
    }

    recordLevelCompletion(levelNum, score, timeSeconds, totalLevels) {
      if (!this.data.completedLevels.includes(levelNum)) {
        this.data.completedLevels.push(levelNum);
        this.data.completedLevels.sort((a, b) => a - b);
      }
      if (levelNum >= this.data.unlockedLevel && levelNum < totalLevels) {
        this.data.unlockedLevel = levelNum + 1;
      }
      const key = String(levelNum);
      if (!this.data.bestScores[key] || score > this.data.bestScores[key]) {
        this.data.bestScores[key] = score;
      }
      if (!this.data.bestTimes[key] || timeSeconds < this.data.bestTimes[key]) {
        this.data.bestTimes[key] = Number(timeSeconds.toFixed(1));
      }
      this.save();
    }

    getTotalBestScore() {
      return Object.values(this.data.bestScores).reduce((sum, val) => sum + Number(val || 0), 0);
    }

    getBestTotalTime() {
      const times = Object.values(this.data.bestTimes);
      if (times.length === 0) return 0;
      return times.reduce((sum, val) => sum + Number(val || 0), 0);
    }

    resetProgress() {
      const preservedSettings = { ...this.data.settings };
      this.data = this.getDefaultData();
      this.data.settings = preservedSettings;
      this.save();
    }
  }

  LW.SaveSystem = SaveSystem;
})(typeof window !== 'undefined' ? window : globalThis);
