/* ==========================================================================
   LOCKED WARD — ParticleSystem (Ambient Dust & Electrical Sparks)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.maxParticles = 165;
    }

    clear() {
      this.particles.length = 0;
    }

    seedAmbientDust(mapW, mapH, count = 42) {
      for (let i = 0; i < count; i++) {
        this.spawnDust(mapW, mapH, true);
      }
    }

    spawnDust(mapW, mapH, initial = false) {
      if (this.particles.length >= this.maxParticles) return;
      const palette = ['#6be8ff', '#b98cff', '#91b8ff', '#d6e7ff'];
      const maxLife = 6 + Math.random() * 5;
      this.particles.push({
        kind: 'dust',
        x: Math.random() * mapW,
        y: Math.random() * mapH,
        vx: (Math.random() - 0.5) * 16,
        vy: -5 - Math.random() * 11,
        size: 1.1 + Math.random() * 2.3,
        alpha: 0.18 + Math.random() * 0.28,
        life: initial ? maxLife * (0.25 + Math.random() * 0.75) : maxLife,
        maxLife,
        swaySeed: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }

    spawnSpark(x, y, color = '#3ef3ff', count = 10) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 140;
        const life = 0.25 + Math.random() * 0.35;
        this.particles.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 1.8 + Math.random() * 2.4,
          alpha: 1,
          life,
          maxLife: life,
          color
        });
      }
    }

    update(dt, mapW, mapH, effectsEnabled) {
      if (effectsEnabled && Math.random() < 0.52) {
        this.spawnDust(mapW, mapH, false);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'dust') {
          p.swaySeed += dt * 1.4;
          p.x += (p.vx + Math.sin(p.swaySeed) * 6) * dt;
          p.y += p.vy * dt;
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.08, dt);
          p.vy *= Math.pow(0.08, dt);
        }
      }
    }
  }

  LW.ParticleSystem = ParticleSystem;
})(typeof window !== 'undefined' ? window : globalThis);
