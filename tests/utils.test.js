/* Unit tests for LW.utils */
'use strict';

module.exports = function registerUtilsTests(test, LW, assert) {
  const { clamp, lerp, dist, formatTime, computeTimedCycle } = LW.utils;

  test('clamp restricts numbers inside [min, max]', () => {
    assert.equal(clamp(-5, 0, 100), 0);
    assert.equal(clamp(42, 0, 100), 42);
    assert.equal(clamp(150, 0, 100), 100);
  });

  test('lerp interpolates linearly', () => {
    assert.equal(lerp(10, 20, 0), 10);
    assert.equal(lerp(10, 20, 0.5), 15);
    assert.equal(lerp(10, 20, 1), 20);
  });

  test('dist computes Euclidean distance', () => {
    assert.equal(dist(0, 0, 3, 4), 5);
    assert.equal(dist(5, 5, 5, 5), 0);
  });

  test('formatTime formats non-negative MM:SS values', () => {
    assert.equal(formatTime(-10), '00:00');
    assert.equal(formatTime(0), '00:00');
    assert.equal(formatTime(9.9), '00:09');
    assert.equal(formatTime(75), '01:15');
    assert.equal(formatTime(600), '10:00');
  });

  test('computeTimedCycle resolves idle, warning, and active windows with negative phase', () => {
    // cycle=4, warn=1, active=1 => idle [0,2), warn [2,3), active [3,4)
    const idle = computeTimedCycle(1.0, 0, 4, 1, 1);
    assert.deepEqual(idle, { warning: false, active: false, warnRatio: 0 });

    const warn = computeTimedCycle(2.5, 0, 4, 1, 1);
    assert.equal(warn.warning, true);
    assert.equal(warn.active, false);
    assert.ok(Math.abs(warn.warnRatio - 0.5) < 1e-9);

    const active = computeTimedCycle(3.2, 0, 4, 1, 1);
    assert.deepEqual(active, { warning: false, active: true, warnRatio: 0 });

    // Negative phase wraps properly into active window (-1.5 -> +2.5 wait: 0 + (-0.5) mod 4 = 3.5 -> active)
    const wrapped = computeTimedCycle(0, -0.5, 4, 1, 1);
    assert.equal(wrapped.active, true);
    assert.equal(wrapped.warning, false);
  });
};
