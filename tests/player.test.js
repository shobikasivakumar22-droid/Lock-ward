/* Unit tests for LW.Player */
'use strict';

module.exports = function registerPlayerTests(test, LW, assert) {
  const { Player } = LW;

  function createStubInput(dx = 0, dy = 0, mouse = null) {
    return {
      getMovementVector: () => ({ dx, dy }),
      mouse: mouse || { x: 0, y: 0, active: false, inCanvas: false, lastMoved: 0 }
    };
  }

  test('Player moves within bounds, aims toward active cursor, and triggers footstep cues', () => {
    const cues = [];
    const audio = { playCue: (c) => cues.push(c) };
    const player = new Player(100, 100);

    const input = createStubInput(1, 0, {
      x: 100,
      y: 250,
      active: true,
      inCanvas: true,
      lastMoved: performance.now()
    });

    player.update(0.25, input, [], 1000, 1000, { x: 0, y: 0 }, false, audio);
    assert.ok(player.x > 100);
    assert.ok(player.facingAngle > 0);
    assert.equal(cues.includes('footstep'), true);
  });

  test('Player battery drains faster inside dark zones and recharges when turned off', () => {
    const audio = { playCue: () => {} };
    const player = new Player(100, 100);

    player.update(2.0, createStubInput(), [], 1000, 1000, { x: 0, y: 0 }, false, audio);
    assert.ok(Math.abs(player.battery - 98.5) < 1e-6);

    player.update(2.0, createStubInput(), [], 1000, 1000, { x: 0, y: 0 }, true, audio);
    assert.ok(Math.abs(player.battery - 93.7) < 1e-6);

    player.flashlightOn = false;
    player.update(1.0, createStubInput(), [], 1000, 1000, { x: 0, y: 0 }, false, audio);
    assert.equal(player.battery, 100);
  });

  test('Player.getFlashlightBeamState adjusts range and flicker for low and depleted battery', () => {
    const player = new Player(100, 100);
    assert.equal(player.getFlashlightBeamState(0).isLow, false);
    assert.equal(player.getFlashlightBeamState(0).coneLen, 420);

    player.battery = 10;
    const low = player.getFlashlightBeamState(0);
    assert.equal(low.isLow, true);
    assert.equal(low.coneLen, 420);

    player.battery = 0;
    const dead = player.getFlashlightBeamState(0);
    assert.equal(dead.hasJuice, false);
    assert.equal(dead.coneLen, 235);
  });

  test('Player.takeDamage applies knockback and respects invulnerability frames', () => {
    const player = new Player(200, 200);
    assert.equal(player.takeDamage(25, 100, 200), true);
    assert.equal(player.health, 75);
    assert.ok(player.knockX > 200);
    assert.ok(player.invulnTimer > 1.0);

    assert.equal(player.takeDamage(25, 100, 200), false);
    assert.equal(player.health, 75);
  });
};
