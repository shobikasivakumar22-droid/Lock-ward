/* ==========================================================================
   LOCKED WARD — Hazard Entity (Spark Zones, Lasers, Patrol Orbs, Falling Debris, Dark Zones)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { clamp, dist, computeTimedCycle } = LW.utils;
  const { CollisionSystem } = LW;

  /** Ward environmental hazard (spark zones, lasers, patrol orbs, falling debris, dark zones). */
  class Hazard {
    constructor(cfg) {
      this.type = cfg.type; // 'spark_zone' | 'moving_orb' | 'laser' | 'falling_hazard' | 'dark_zone'
      this.cfg = cfg;
      this.damage = cfg.damage || 20;
      this.phase = cfg.phase || 0;
      this.active = false;
      this.warning = false;
      this.warnRatio = 0;

      // For moving_orb
      if (this.type === 'moving_orb') {
        this.points = cfg.points;
        this.speed = cfg.speed || 120;
        this.radius = cfg.radius || 22;
        this.color = cfg.color || '#3ef3ff';
        this.x = this.points[0].x;
        this.y = this.points[0].y;
        this.segIndex = 0;
        this.pingPong = cfg.pingPong !== false && this.points.length === 2;
        this.dir = 1;
      }
    }

    /** Advance hazard cycle timers or patrol waypoint movement. */
    update(dt, time) {
      if (this.type === 'spark_zone' || this.type === 'laser' || this.type === 'falling_hazard') {
        const defaultCycle = this.type === 'falling_hazard' ? 4.5 : 4.0;
        const defaultWarn = this.type === 'falling_hazard' ? 1.5 : this.type === 'laser' ? 0.9 : 1.0;
        const activeDur = this.type === 'laser'
          ? (this.cfg.onDuration || 1.6)
          : (this.cfg.activeDuration || (this.type === 'falling_hazard' ? 0.7 : 1.4));
        const res = computeTimedCycle(
          time,
          this.phase,
          this.cfg.cycle || defaultCycle,
          this.cfg.warnDuration || defaultWarn,
          activeDur
        );
        this.warning = res.warning;
        this.active = res.active;
        this.warnRatio = res.warnRatio;
      } else if (this.type === 'moving_orb') {
        this.active = true;
        if (!this.points || this.points.length < 2) return;
        let nextIdx = this.segIndex + this.dir;
        if (nextIdx >= this.points.length || nextIdx < 0) {
          if (this.pingPong) {
            this.dir *= -1;
            nextIdx = this.segIndex + this.dir;
          } else {
            nextIdx = 0;
          }
        }
        const target = this.points[nextIdx];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const d = Math.hypot(dx, dy);
        const step = this.speed * dt;
        if (d <= step) {
          this.x = target.x;
          this.y = target.y;
          this.segIndex = nextIdx;
        } else {
          this.x += (dx / d) * step;
          this.y += (dy / d) * step;
        }
      }
    }

    /** Return true if the active hazard geometry currently intersects the player. */
    hitsPlayer(player) {
      if (this.type === 'dark_zone') return false;
      if (!this.active) return false;
      if (this.type === 'spark_zone') {
        return CollisionSystem.circleRect(player.x, player.y, player.radius - 2, this.cfg);
      }
      if (this.type === 'moving_orb') {
        return dist(player.x, player.y, this.x, this.y) < player.radius + this.radius - 4;
      }
      if (this.type === 'laser') {
        return CollisionSystem.segmentCircle(
          this.cfg.x1, this.cfg.y1, this.cfg.x2, this.cfg.y2,
          player.x, player.y, player.radius - 2
        );
      }
      if (this.type === 'falling_hazard') {
        return dist(player.x, player.y, this.cfg.x, this.cfg.y) < player.radius + (this.cfg.radius || 38) - 5;
      }
      return false;
    }

    getCenter() {
      if (this.type === 'moving_orb') return { x: this.x, y: this.y };
      if (this.type === 'laser') {
        return { x: (this.cfg.x1 + this.cfg.x2) * 0.5, y: (this.cfg.y1 + this.cfg.y2) * 0.5 };
      }
      if (this.type === 'falling_hazard') return { x: this.cfg.x, y: this.cfg.y };
      return { x: this.cfg.x + (this.cfg.w || 0) * 0.5, y: this.cfg.y + (this.cfg.h || 0) * 0.5 };
    }

    /** Return minimum distance from the hazard perimeter to the player (used for danger tension). */
    distanceToPlayer(player) {
      if (this.type === 'moving_orb') {
        return dist(player.x, player.y, this.x, this.y);
      }
      if (this.type === 'laser') {
        return CollisionSystem.segmentDist(this.cfg.x1, this.cfg.y1, this.cfg.x2, this.cfg.y2, player.x, player.y);
      }
      if (this.type === 'falling_hazard') {
        return Math.max(0, dist(player.x, player.y, this.cfg.x, this.cfg.y) - (this.cfg.radius || 44));
      }
      if (this.type === 'spark_zone') {
        const nx = clamp(player.x, this.cfg.x, this.cfg.x + this.cfg.w);
        const ny = clamp(player.y, this.cfg.y, this.cfg.y + this.cfg.h);
        return dist(player.x, player.y, nx, ny);
      }
      return Infinity;
    }
  }

  LW.Hazard = Hazard;
})(typeof window !== 'undefined' ? window : globalThis);
