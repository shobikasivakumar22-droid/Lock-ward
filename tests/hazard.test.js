/* Unit tests for LW.Hazard */
'use strict';

module.exports = function registerHazardTests(test, LW, assert) {
  const { Hazard } = LW;

  test('spark_zone and falling_hazard toggle warning/active windows and detect hits', () => {
    const spark = new Hazard({
      type: 'spark_zone', x: 100, y: 100, w: 80, h: 60,
      cycle: 4, warnDuration: 1, activeDuration: 1.5, damage: 25
    });

    spark.update(0.1, 2.0);
    assert.equal(spark.warning, true);
    assert.equal(spark.active, false);
    assert.equal(spark.hitsPlayer({ x: 140, y: 130, radius: 15 }), false);

    spark.update(0.1, 3.0);
    assert.equal(spark.active, true);
    assert.equal(spark.hitsPlayer({ x: 140, y: 130, radius: 15 }), true);
    assert.equal(spark.hitsPlayer({ x: 300, y: 300, radius: 15 }), false);

    const debris = new Hazard({
      type: 'falling_hazard', x: 200, y: 200, radius: 36,
      cycle: 4.5, warnDuration: 1.5, activeDuration: 0.7
    });
    debris.update(0.1, 4.1);
    assert.equal(debris.active, true);
    assert.equal(debris.hitsPlayer({ x: 210, y: 210, radius: 15 }), true);
    assert.equal(debris.hitsPlayer({ x: 300, y: 300, radius: 15 }), false);
  });

  test('laser hits along beam segment when active and dark_zone never deals damage', () => {
    const laser = new Hazard({
      type: 'laser', x1: 50, y1: 100, x2: 250, y2: 100,
      cycle: 4, warnDuration: 0.9, onDuration: 1.6
    });
    laser.update(0.1, 3.0);
    assert.equal(laser.active, true);
    assert.equal(laser.hitsPlayer({ x: 150, y: 105, radius: 15 }), true);
    assert.equal(laser.hitsPlayer({ x: 150, y: 140, radius: 15 }), false);

    const dark = new Hazard({ type: 'dark_zone', x: 0, y: 0, w: 100, h: 100 });
    dark.update(0.5, 5.0);
    assert.equal(dark.hitsPlayer({ x: 50, y: 50, radius: 15 }), false);
    assert.equal(dark.distanceToPlayer({ x: 50, y: 50 }), Infinity);
  });

  test('moving_orb traverses 2-point ping-pong and 3+ waypoint loop patrols', () => {
    const pingPong = new Hazard({
      type: 'moving_orb',
      points: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
      speed: 100
    });
    pingPong.update(1.0, 1.0);
    assert.equal(pingPong.x, 100);
    pingPong.update(0.5, 1.5);
    assert.equal(pingPong.x, 50);

    const loopOrb = new Hazard({
      type: 'moving_orb',
      points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
      speed: 100,
      pingPong: false
    });
    loopOrb.update(1.0, 1.0); // -> (100, 0)
    assert.deepEqual({ x: loopOrb.x, y: loopOrb.y }, { x: 100, y: 0 });
    loopOrb.update(1.0, 2.0); // -> (100, 100)
    assert.deepEqual({ x: loopOrb.x, y: loopOrb.y }, { x: 100, y: 100 });
    loopOrb.update(1.5, 3.5); // heading back toward (0, 0)
    assert.ok(loopOrb.x < 100 && loopOrb.y < 100);
  });
};
