/* Unit tests for LW.Inventory and LW.PowerSystem */
'use strict';

module.exports = function registerSystemsTests(test, LW, assert) {
  const { Inventory, PowerSystem } = LW;

  test('Inventory tracks items, ignores clue pickups as inventory items, and consumes accurately', () => {
    const inv = new Inventory();
    inv.addItem('fuse', 2);
    inv.addItem('keycard', 1);
    inv.addItem('clue', 1);

    assert.equal(inv.getCount('fuse'), 2);
    assert.equal(inv.hasItem('fuse', 2), true);
    assert.equal(inv.hasItem('clue'), false);

    assert.equal(inv.consumeItem('fuse', 3), false);
    assert.equal(inv.getCount('fuse'), 2);

    assert.equal(inv.consumeItem('fuse', 1), true);
    assert.equal(inv.getCount('fuse'), 1);

    assert.equal(inv.consumeItem('fuse', 1), true);
    assert.equal(inv.getCount('fuse'), 0);
    assert.equal(inv.hasItem('fuse'), false);
  });

  test('Inventory addClue deduplicates by clue id', () => {
    const inv = new Inventory();
    inv.addClue('log_1', 'Breaker Order', '2-1-3');
    inv.addClue('log_1', 'Duplicate', 'Should ignore');
    inv.addClue('log_2', 'Ward Note', 'Basement');

    assert.equal(inv.clues.length, 2);
    assert.equal(inv.clues[0].detail, '2-1-3');
    assert.equal(inv.clues[1].id, 'log_2');
  });

  test('PowerSystem clamps power to [0, 100], triggers surgeFlash, and lerps displayPower', () => {
    const ps = new PowerSystem(15);
    assert.equal(ps.power, 15);
    assert.equal(ps.surgeFlash, 0);

    const added1 = ps.addPower(35);
    assert.equal(added1, 35);
    assert.equal(ps.power, 50);
    assert.equal(ps.surgeFlash, 1.0);

    const added2 = ps.addPower(90);
    assert.equal(added2, 50);
    assert.equal(ps.power, 100);

    ps.update(0.5);
    assert.ok(ps.displayPower > 15 && ps.displayPower <= 100);
    assert.ok(ps.surgeFlash < 1.0 && ps.surgeFlash >= 0);

    const negativeClamp = ps.addPower(-500);
    assert.equal(negativeClamp, -100);
    assert.equal(ps.power, 0);
  });
};
