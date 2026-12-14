/* Unit tests for LW.Door */
'use strict';

module.exports = function registerDoorTests(test, LW, assert) {
  const { Door, Inventory, DOOR_STATES } = LW;

  test('REQUIRES_FUSE distinguishes direct fuse doors from linked fuse-box doors', () => {
    const inv = new Inventory();
    inv.addItem('fuse', 1);

    const directDoor = new Door({
      id: 'd_direct', x: 0, y: 0, w: 60, h: 16,
      state: DOOR_STATES.REQUIRES_FUSE, requiredItem: 'fuse'
    });
    assert.equal(directDoor.canUnlock(inv, 0), true);
    assert.equal(directDoor.unlock(inv), true);
    assert.equal(directDoor.state, DOOR_STATES.UNLOCKED);
    assert.equal(inv.getCount('fuse'), 0);

    inv.addItem('fuse', 1);
    const linkedDoor = new Door({
      id: 'd_linked', x: 0, y: 0, w: 60, h: 16,
      state: DOOR_STATES.REQUIRES_FUSE, requiredItem: 'fuse', linkedId: 'fb_1'
    });
    assert.equal(linkedDoor.canUnlock(inv, 0), false);
    assert.equal(linkedDoor.getPrompt(inv, 0).sub, 'POWER VIA FUSE BOX');
  });

  test('REQUIRES_KEYCARD checks optional power threshold and keeps keycard on unlock', () => {
    const inv = new Inventory();
    const door = new Door({
      id: 'd_key', x: 0, y: 0, w: 60, h: 16,
      state: DOOR_STATES.REQUIRES_KEYCARD, requiredItem: 'keycard', requiredPower: 60
    });

    assert.equal(door.canUnlock(inv, 100), false);
    inv.addItem('keycard', 1);
    assert.equal(door.canUnlock(inv, 40), false);
    assert.equal(door.getPrompt(inv, 40).sub, 'REQUIRES KEYCARD & 60% POWER');
    assert.equal(door.canUnlock(inv, 60), true);
    assert.equal(door.unlock(inv), true);
    assert.equal(inv.hasItem('keycard'), true);
  });

  test('REQUIRES_POWER auto-unlocks when autoOpenOnPower is enabled', () => {
    const inv = new Inventory();
    const door = new Door({
      id: 'd_exit', x: 0, y: 0, w: 80, h: 16,
      state: DOOR_STATES.REQUIRES_POWER, requiredPower: 100, autoOpenOnPower: true
    });

    assert.equal(door.update(0.1, 1, 75), false);
    assert.equal(door.state, DOOR_STATES.REQUIRES_POWER);

    assert.equal(door.update(0.1, 2, 100), true);
    assert.equal(door.state, DOOR_STATES.UNLOCKED);
  });

  test('TIMED door updates timedOpen, timedRemaining, prompts, and respects timedOverride', () => {
    const inv = new Inventory();
    const door = new Door({
      id: 'd_timed', x: 0, y: 0, w: 60, h: 16,
      state: DOOR_STATES.TIMED,
      timedCycle: { open: 4, closed: 2, phase: 0 }
    });

    door.update(0.1, 1.5, 0);
    assert.equal(door.timedOpen, true);
    assert.ok(Math.abs(door.timedRemaining - 2.5) < 1e-9);
    assert.match(door.getPrompt(inv, 0).title, /^TIMED AIRLOCK OPEN \(2\.5s\)$/);

    door.update(0.1, 5.0, 0);
    assert.equal(door.timedOpen, false);
    assert.ok(Math.abs(door.timedRemaining - 1.0) < 1e-9);
    assert.match(door.getPrompt(inv, 0).title, /^DOOR LOCKED \(1\.0s\)$/);

    door.timedOverride = true;
    door.update(0.1, 5.0, 0);
    assert.equal(door.timedOpen, true);
    assert.equal(door.timedRemaining, 0);
  });
};
