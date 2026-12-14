/* ==========================================================================
   LOCKED WARD — AudioSystem (Procedural Web Audio + External Cue Slots)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});

  class AudioSystem {
    constructor(settings) {
      this.settings = settings;
      this.ctx = null;
      this.externalTracks = new Map();
      this.ambientActive = false;
      this.ambientNodes = null;
      this.ambientStopTimer = null;
      this.lastStepTime = 0;
      this.heartbeatTimer = null;
      this.cueTimers = new Set();
    }

    registerExternalTrack(cueName, filePath) {
      try {
        const audio = new window.Audio(filePath);
        audio.preload = 'auto';
        this.externalTracks.set(cueName, audio);
      } catch (_err) {
        // Ignore if Audio constructor unavailable
      }
    }

    unlockContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.settings.musicEnabled && !this.ambientActive) {
        this.startAmbient();
      }
      return true;
    }

    updateSettings(settings) {
      this.settings = settings;
      if (!this.settings.soundEnabled) {
        this.clearCueTimers();
      }
      if (!this.settings.musicEnabled) {
        this.stopAmbient();
      } else if (this.ctx && !this.ambientActive) {
        this.startAmbient();
      }
    }

    /** Cancel any delayed arpeggio or multi-tone cue callbacks. */
    clearCueTimers() {
      this.cueTimers.forEach((id) => clearTimeout(id));
      this.cueTimers.clear();
    }

    /** Schedule a delayed tone while tracking its timer for mute cancellation. */
    scheduleCueTone(delayMs, freq, duration, type, volume, attack, freqEnd) {
      const id = window.setTimeout(() => {
        this.cueTimers.delete(id);
        if (this.settings.soundEnabled) {
          this.playTone(freq, duration, type, volume, attack, freqEnd);
        }
      }, delayMs);
      this.cueTimers.add(id);
      return id;
    }

    startAmbient() {
      if (!this.settings.musicEnabled || this.ambientActive || !this.ctx) return;
      if (this.ambientStopTimer) {
        window.clearTimeout(this.ambientStopTimer);
        this.ambientStopTimer = null;
      }
      try {
        const now = this.ctx.currentTime;
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.exponentialRampToValueAtTime(0.055, now + 1.8);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(160, now);

        const osc1 = this.ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(52, now);

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(78.3, now);

        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.18, now);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(45, now);

        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(master);
        master.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        lfo.start(now);

        this.ambientNodes = { master, filter, lfoGain, osc1, osc2, lfo };
        this.ambientActive = true;

        this.heartbeatTimer = window.setInterval(() => {
          if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
          this.playTone(620, 0.06, 'sine', 0.015, 0.04);
        }, 4200);
      } catch (_err) {
        this.ambientActive = false;
      }
    }

    stopAmbient() {
      if (this.heartbeatTimer) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (!this.ambientActive || !this.ambientNodes || !this.ctx) {
        this.ambientActive = false;
        return;
      }
      try {
        const { master, filter, lfoGain, osc1, osc2, lfo } = this.ambientNodes;
        const now = this.ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        this.ambientStopTimer = window.setTimeout(() => {
          this.ambientStopTimer = null;
          try {
            osc1.stop();
            osc2.stop();
            lfo.stop();
            lfoGain.disconnect();
            filter.disconnect();
            master.disconnect();
          } catch (_e) {}
        }, 350);
      } catch (_err) {}
      this.ambientNodes = null;
      this.ambientActive = false;
    }

    playTone(freq, duration, type = 'sine', volume = 0.12, attack = 0.01, slideTo = null) {
      if (!this.settings.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_err) {}
    }

    playNoiseBurst(duration = 0.14, volume = 0.09, bandFreq = 1200) {
      if (!this.settings.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const sampleCount = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = bandFreq;
        filter.Q.value = 1.6;

        const gain = this.ctx.createGain();
        gain.gain.value = volume;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        source.start();
      } catch (_err) {}
    }

    playCue(cue) {
      if (!this.settings.soundEnabled) return;
      const ext = this.externalTracks.get(cue);
      if (ext) {
        try {
          ext.currentTime = 0;
          ext.play().catch(() => {});
          return;
        } catch (_err) {}
      }

      this.unlockContext();
      switch (cue) {
        case 'ui_click':
          this.playTone(540, 0.06, 'triangle', 0.08, 0.004, 720);
          break;
        case 'pickup':
          this.playTone(580, 0.1, 'sine', 0.12, 0.005, 880);
          this.scheduleCueTone(65, 880, 0.14, 'sine', 0.11, 0.005, 1180);
          break;
        case 'switch':
          this.playTone(340, 0.08, 'square', 0.08, 0.003, 520);
          break;
        case 'flashlight':
          this.playTone(620, 0.035, 'triangle', 0.075, 0.002, 420);
          this.playNoiseBurst(0.03, 0.04, 1800);
          break;
        case 'countdown_tick':
          this.playTone(940, 0.055, 'sine', 0.07, 0.003, 820);
          break;
        case 'door_locked':
          this.playTone(135, 0.12, 'sawtooth', 0.11, 0.005, 80);
          this.scheduleCueTone(90, 110, 0.14, 'sawtooth', 0.1, 0.005, 70);
          break;
        case 'door_unlock':
          this.playTone(440, 0.1, 'triangle', 0.12, 0.005, 660);
          this.playNoiseBurst(0.22, 0.07, 900);
          this.scheduleCueTone(80, 760, 0.16, 'sine', 0.1, 0.005, 980);
          break;
        case 'power_surge':
          this.playTone(110, 0.55, 'sawtooth', 0.11, 0.02, 440);
          this.playTone(220, 0.5, 'triangle', 0.1, 0.04, 880);
          break;
        case 'spark':
          this.playNoiseBurst(0.11, 0.08, 2800);
          this.playTone(960, 0.07, 'sawtooth', 0.05, 0.002, 320);
          break;
        case 'damage':
          this.playNoiseBurst(0.2, 0.14, 750);
          this.playTone(180, 0.25, 'sawtooth', 0.16, 0.005, 55);
          break;
        case 'puzzle_ok':
          this.playTone(523.25, 0.12, 'triangle', 0.12, 0.006);
          this.scheduleCueTone(85, 659.25, 0.14, 'triangle', 0.12, 0.006);
          this.scheduleCueTone(170, 783.99, 0.22, 'sine', 0.13, 0.006);
          break;
        case 'puzzle_err':
          this.playTone(210, 0.18, 'sawtooth', 0.12, 0.005, 145);
          this.scheduleCueTone(110, 155, 0.22, 'sawtooth', 0.12, 0.005, 110);
          break;
        case 'warning':
          this.playTone(780, 0.12, 'square', 0.07, 0.005, 620);
          break;
        case 'footstep': {
          const now = performance.now();
          if (now - this.lastStepTime > 290) {
            this.lastStepTime = now;
            this.playNoiseBurst(0.045, 0.03, 380 + Math.random() * 140);
          }
          break;
        }
        case 'level_complete':
          [440, 554.37, 659.25, 880].forEach((note, idx) => {
            this.scheduleCueTone(idx * 95, note, 0.28, 'triangle', 0.12, 0.01);
          });
          break;
        case 'victory':
          [392, 493.88, 587.33, 783.99, 987.77].forEach((note, idx) => {
            this.scheduleCueTone(idx * 115, note, 0.42, 'triangle', 0.13, 0.01);
          });
          break;
        case 'game_over':
          [260, 220, 175, 120].forEach((note, idx) => {
            this.scheduleCueTone(idx * 150, note, 0.34, 'sawtooth', 0.11, 0.01);
          });
          break;
        default:
          break;
      }
    }
  }

  LW.AudioSystem = AudioSystem;
})(typeof window !== 'undefined' ? window : globalThis);
