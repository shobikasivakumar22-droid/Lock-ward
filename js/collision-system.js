/* ==========================================================================
   LOCKED WARD — CollisionSystem (Circle-Rect & Segment Geometry)
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});
  const { clamp, dist } = LW.utils;

  /** Static 2D collision detection and sliding resolution helpers. */
  class CollisionSystem {
    /** Return true if a circle overlaps an axis-aligned rectangle. */
    static circleRect(cx, cy, cr, rect) {
      const nearestX = clamp(cx, rect.x, rect.x + rect.w);
      const nearestY = clamp(cy, rect.y, rect.y + rect.h);
      const dx = cx - nearestX;
      const dy = cy - nearestY;
      return dx * dx + dy * dy < cr * cr;
    }

    /** Push a circular entity out of an overlapping rectangle. */
    static resolveCircleRect(entity, rect) {
      const nearestX = clamp(entity.x, rect.x, rect.x + rect.w);
      const nearestY = clamp(entity.y, rect.y, rect.y + rect.h);
      const dx = entity.x - nearestX;
      const dy = entity.y - nearestY;
      const d2 = dx * dx + dy * dy;
      if (d2 >= entity.radius * entity.radius) return;

      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const overlap = entity.radius - d;
        entity.x += (dx / d) * overlap;
        entity.y += (dy / d) * overlap;
      } else {
        // Center is inside rect; push out along shortest axis
        const leftPen = Math.abs(entity.x - rect.x);
        const rightPen = Math.abs(rect.x + rect.w - entity.x);
        const topPen = Math.abs(entity.y - rect.y);
        const bottomPen = Math.abs(rect.y + rect.h - entity.y);
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) entity.x = rect.x - entity.radius;
        else if (minPen === rightPen) entity.x = rect.x + rect.w + entity.radius;
        else if (minPen === topPen) entity.y = rect.y - entity.radius;
        else entity.y = rect.y + rect.h + entity.radius;
      }
    }

    /** Compute shortest Euclidean distance from a point to a line segment. */
    static segmentDist(x1, y1, x2, y2, cx, cy) {
      const vx = x2 - x1;
      const vy = y2 - y1;
      const lenSq = vx * vx + vy * vy;
      if (lenSq === 0) return dist(x1, y1, cx, cy);
      const t = clamp(((cx - x1) * vx + (cy - y1) * vy) / lenSq, 0, 1);
      const px = x1 + t * vx;
      const py = y1 + t * vy;
      return dist(px, py, cx, cy);
    }

    /** Return true if a line segment intersects a circle of radius `cr`. */
    static segmentCircle(x1, y1, x2, y2, cx, cy, cr) {
      return this.segmentDist(x1, y1, x2, y2, cx, cy) <= cr;
    }

    /** Move an entity by `(dx, dy)` along separated axes with corner stabilization. */
    static moveWithCollision(entity, dx, dy, solids, mapW, mapH) {
      entity.x = clamp(entity.x + dx, entity.radius, mapW - entity.radius);
      for (let i = 0; i < solids.length; i++) {
        this.resolveCircleRect(entity, solids[i]);
      }
      entity.y = clamp(entity.y + dy, entity.radius, mapH - entity.radius);
      for (let i = 0; i < solids.length; i++) {
        this.resolveCircleRect(entity, solids[i]);
      }
      // Second stabilization pass prevents corner snagging between adjacent walls
      for (let i = 0; i < solids.length; i++) {
        this.resolveCircleRect(entity, solids[i]);
      }
      entity.x = clamp(entity.x, entity.radius, mapW - entity.radius);
      entity.y = clamp(entity.y, entity.radius, mapH - entity.radius);
    }
  }

  LW.CollisionSystem = CollisionSystem;
})(typeof window !== 'undefined' ? window : globalThis);
