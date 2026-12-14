/* ==========================================================================
   LOCKED WARD — Math, Timing, DOM & Canvas Helper Utilities
   ========================================================================== */

(function (root) {
  'use strict';

  const LW = (root.LockedWard = root.LockedWard || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function computeTimedCycle(time, phase, cycle, warnDur, activeDur) {
    const safeCycle = Math.max(0.1, cycle);
    const raw = time + (phase || 0);
    const t = ((raw % safeCycle) + safeCycle) % safeCycle;
    const warnStart = safeCycle - warnDur - activeDur;
    const activeStart = safeCycle - activeDur;
    const warning = t >= warnStart && t < activeStart;
    const active = t >= activeStart;
    const warnRatio = warning && warnDur > 0 ? (t - warnStart) / warnDur : 0;
    return { warning, active, warnRatio };
  }

  function blurActiveControl() {
    if (typeof document === 'undefined') return;
    const active = document.activeElement;
    if (active && active !== document.body && typeof active.blur === 'function') {
      active.blur();
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  }

  LW.utils = {
    clamp,
    lerp,
    dist,
    formatTime,
    computeTimedCycle,
    blurActiveControl,
    drawRoundedRect
  };
})(typeof window !== 'undefined' ? window : globalThis);
