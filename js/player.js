/* ==========================================================================
   LOCKED WARD — Player Entity (Movement, Aiming, Flashlight & Health)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { CollisionSystem } = LW;

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 15;
      this.speed = 220;
      this.facingAngle = 0;
      this.walkCycle = 0;
      this.isMoving = false;
      this.health = 100;
      this.maxHealth = 100;
      this.invulnTimer = 0;
      this.knockX = 0;
      this.knockY = 0;
      this.flashlightOn = true;
      this.battery = 100;
      this.damageFlash = 0;
    }

    update(dt, input, solids, mapW, mapH, camera, inDarkZone, audio) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);

      const move = input.getMovementVector();
      this.isMoving = move.dx !== 0 || move.dy !== 0;

      if (this.isMoving) {
        this.walkCycle += dt * 11;
        audio.playCue('footstep');
      }

      // Aim smoothly toward active mouse cursor in canvas, or movement direction
      const mouseRecent = input.mouse.active && input.mouse.inCanvas && performance.now() - input.mouse.lastMoved < 1800;
      if (mouseRecent) {
        const worldMX = input.mouse.x + camera.x;
        const worldMY = input.mouse.y + camera.y;
        const targetAngle = Math.atan2(worldMY - this.y, worldMX - this.x);
        let diff = targetAngle - this.facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingAngle += diff * Math.min(1, dt * 18);
      } else if (this.isMoving) {
        const targetAngle = Math.atan2(move.dy, move.dx);
        let diff = targetAngle - this.facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingAngle += diff * Math.min(1, dt * 14);
      }

      const stepX = (move.dx * this.speed + this.knockX) * dt;
      const stepY = (move.dy * this.speed + this.knockY) * dt;
      this.knockX *= Math.pow(0.05, dt);
      this.knockY *= Math.pow(0.05, dt);

      CollisionSystem.moveWithCollision(this, stepX, stepY, solids, mapW, mapH);

      // Fair flashlight battery drain/recharge
      if (this.flashlightOn) {
        const drainRate = inDarkZone ? 2.4 : 0.75;
        this.battery = Math.max(0, this.battery - drainRate * dt);
      } else {
        this.battery = Math.min(100, this.battery + 6.5 * dt);
      }
    }

    takeDamage(amount, srcX, srcY) {
      if (this.invulnTimer > 0) return false;
      this.health = Math.max(0, this.health - amount);
      this.invulnTimer = 1.25;
      this.damageFlash = 1.0;

      const ang = Math.atan2(this.y - srcY, this.x - srcX);
      this.knockX = Math.cos(ang) * 260;
      this.knockY = Math.sin(ang) * 260;
      return true;
    }

    /** Compute beam geometry and low-battery flicker multiplier for the renderer. */
    getFlashlightBeamState(time) {
      const hasJuice = this.battery > 0;
      const isLow = hasJuice && this.battery <= 15;
      const lowFlicker = isLow && (Math.sin(time * 28) * Math.sin(time * 13) > 0.52) ? 0.62 : 1;
      const deadFlicker = Math.sin(time * 24) > -0.3;
      return {
        hasJuice,
        isLow,
        lowFlicker,
        coneLen: hasJuice ? 420 : 235,
        coneHalfAngle: hasJuice ? 0.52 : 0.30,
        beamHalfAngle: hasJuice ? 0.50 : 0.28,
        maskAlpha: hasJuice ? 0.98 * lowFlicker : (deadFlicker ? 0.78 : 0.42),
        beamAlpha: hasJuice ? 0.23 * lowFlicker : (deadFlicker ? 0.14 : 0.06)
      };
    }
  }

  LW.Player = Player;
})(typeof window !== 'undefined' ? window : globalThis);
