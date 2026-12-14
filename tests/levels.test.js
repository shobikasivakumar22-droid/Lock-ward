/* Structural and balance validation tests across all 5 Locked Ward levels */
'use strict';

module.exports = function registerLevelTests(test, LW, assert) {
  const { LEVEL_CONFIGS, Level, CollisionSystem, DOOR_STATES } = LW;

  test('LEVEL_CONFIGS contains 5 sequential levels with valid bounds and unique entity IDs', () => {
    assert.equal(LEVEL_CONFIGS.length, 5);

    LEVEL_CONFIGS.forEach((cfg, idx) => {
      assert.equal(cfg.id, idx + 1, `Expected sequential level id ${idx + 1}`);
      assert.ok(cfg.mapWidth >= 1280 && cfg.mapHeight >= 720, `Level ${cfg.id} map size`);
      assert.ok(Array.isArray(cfg.zones) && cfg.zones.length > 0, `Level ${cfg.id} defines floor zones`);

      assert.ok(cfg.exit.x > 0 && cfg.exit.x < cfg.mapWidth, `Level ${cfg.id} exit.x in bounds`);
      assert.ok(cfg.exit.y > 0 && cfg.exit.y < cfg.mapHeight, `Level ${cfg.id} exit.y in bounds`);

      const seenIds = new Set();
      const entities = [
        ...(cfg.doors || []),
        ...(cfg.items || []),
        ...(cfg.terminals || []),
        ...(cfg.generators || []),
        ...(cfg.switches || [])
      ];
      for (const ent of entities) {
        assert.ok(ent.id && !seenIds.has(ent.id), `Level ${cfg.id} unique entity id: ${ent.id}`);
        seenIds.add(ent.id);
      }
    });
  });

  test('Every level playerStart spawns free of walls, furniture, generators, and closed doors', () => {
    for (const cfg of LEVEL_CONFIGS) {
      const level = new Level(cfg);
      const solids = level.getSolidRects();
      const r = 15;
      for (const rect of solids) {
        assert.equal(
          CollisionSystem.circleRect(cfg.playerStart.x, cfg.playerStart.y, r, rect),
          false,
          `Level ${cfg.id} playerStart overlaps solid ${rect.id || rect.type || 'wall'}`
        );
      }
    }
  });

  test('Every level supplies >= 100% achievable power and sufficient consumable items', () => {
    for (const cfg of LEVEL_CONFIGS) {
      let maxPower = 0;
      const itemSupplies = {};
      for (const it of cfg.items || []) {
        itemSupplies[it.type] = (itemSupplies[it.type] || 0) + (it.count || 1);
      }

      const consumedNeeds = {};
      for (const term of cfg.terminals || []) {
        maxPower += term.powerGrant || 0;
        if (term.requiresItem && term.consumeOnSolve) {
          consumedNeeds[term.requiresItem] = (consumedNeeds[term.requiresItem] || 0) + (term.requiresCount || 1);
        }
      }
      for (const gen of cfg.generators || []) {
        maxPower += gen.powerGrant || 0;
      }
      for (const sw of cfg.switches || []) {
        if (!sw.isDecoy) maxPower += sw.powerGrant || 0;
      }
      if (cfg.sequencePuzzles) {
        for (const seq of Object.values(cfg.sequencePuzzles)) {
          maxPower += seq.powerGrant || 0;
        }
      }

      assert.ok(maxPower >= 100, `Level ${cfg.id} total achievable power (${maxPower}) must be >= 100`);

      for (const door of cfg.doors || []) {
        if (door.state === DOOR_STATES.REQUIRES_FUSE && !door.linkedId) {
          consumedNeeds.fuse = (consumedNeeds.fuse || 0) + 1;
        }
      }

      for (const [type, needed] of Object.entries(consumedNeeds)) {
        assert.ok((itemSupplies[type] || 0) >= needed, `Level ${cfg.id} needs >= ${needed} ${type}, found ${itemSupplies[type] || 0}`);
      }
    }
  });

  test('All door unlock references, linkedIds, and timed overrides resolve to valid entities', () => {
    for (const cfg of LEVEL_CONFIGS) {
      const doorIds = new Set((cfg.doors || []).map((d) => d.id));
      const terminalAndGenIds = new Set([
        ...(cfg.terminals || []).map((t) => t.id),
        ...(cfg.generators || []).map((g) => g.id)
      ]);

      for (const door of cfg.doors || []) {
        if (door.linkedId) {
          assert.equal(terminalAndGenIds.has(door.linkedId), true, `Level ${cfg.id} door ${door.id} linkedId ${door.linkedId}`);
        }
      }
      for (const holder of [...(cfg.terminals || []), ...(cfg.generators || [])]) {
        if (holder.unlocksDoorId) {
          assert.equal(doorIds.has(holder.unlocksDoorId), true, `Level ${cfg.id} ${holder.id} unlocksDoorId ${holder.unlocksDoorId}`);
        }
      }
      for (const sw of cfg.switches || []) {
        if (sw.opensDoorId) {
          assert.equal(doorIds.has(sw.opensDoorId), true, `Level ${cfg.id} ${sw.id} opensDoorId ${sw.opensDoorId}`);
        }
        if (sw.overrideTimedDoorId) {
          assert.equal(doorIds.has(sw.overrideTimedDoorId), true, `Level ${cfg.id} ${sw.id} overrideTimedDoorId ${sw.overrideTimedDoorId}`);
        }
      }
    }
  });
};
