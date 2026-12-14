/* Unit tests for LW.PuzzleManager static helpers & level puzzle configs */
'use strict';

module.exports = function registerPuzzleTests(test, LW, assert) {
  const { PuzzleManager, LEVEL_CONFIGS } = LW;

  function canSubsetSum(values, target) {
    const dp = new Set([0]);
    for (const v of values) {
      for (const cur of Array.from(dp)) {
        dp.add(cur + v);
      }
    }
    return dp.has(target);
  }

  test('PuzzleManager.getTilePorts rotates N/E/S/W ports clockwise including negative rotations', () => {
    assert.deepEqual(PuzzleManager.getTilePorts('I', 0), [1, 0, 1, 0]);
    assert.deepEqual(PuzzleManager.getTilePorts('I', 1), [0, 1, 0, 1]);
    assert.deepEqual(PuzzleManager.getTilePorts('L', 0), [1, 1, 0, 0]);
    assert.deepEqual(PuzzleManager.getTilePorts('L', 1), [0, 1, 1, 0]);
    assert.deepEqual(PuzzleManager.getTilePorts('L', -1), [1, 0, 0, 1]);
    assert.deepEqual(PuzzleManager.getTilePorts('T', 2), [1, 0, 1, 1]);
    assert.deepEqual(PuzzleManager.getTilePorts('X', 3), [1, 1, 1, 1]);
  });

  test('PuzzleManager.evaluateRoutingGrid validates guards, partial conduction, and full circuit solve', () => {
    assert.equal(PuzzleManager.evaluateRoutingGrid(2, 2, [], 0, 0).solved, false);
    assert.equal(PuzzleManager.evaluateRoutingGrid(2, 2, [{ shape: 'I', rot: 1 }, { shape: 'I', rot: 1 }, { shape: 'I', rot: 1 }, { shape: 'I', rot: 1 }], -1, 0).solved, false);

    // 2x3 grid: inRow 0, outRow 1. Unsolved first, then aligned path across L corners
    const brokenTiles = [
      { shape: 'I', rot: 1 }, { shape: 'L', rot: 0 }, { shape: 'I', rot: 0 },
      { shape: 'I', rot: 0 }, { shape: 'L', rot: 1 }, { shape: 'I', rot: 1 }
    ];
    const brokenRes = PuzzleManager.evaluateRoutingGrid(2, 3, brokenTiles, 0, 1);
    assert.equal(brokenRes.solved, false);
    assert.equal(brokenRes.powered.has(0), true);

    const solvedTiles = [
      { shape: 'I', rot: 1 }, { shape: 'L', rot: 2 }, { shape: 'I', rot: 0 },
      { shape: 'I', rot: 0 }, { shape: 'L', rot: 0 }, { shape: 'I', rot: 1 }
    ];
    const solvedRes = PuzzleManager.evaluateRoutingGrid(2, 3, solvedTiles, 0, 1);
    assert.equal(solvedRes.solved, true);
    assert.deepEqual(Array.from(solvedRes.powered).sort((a, b) => a - b), [0, 1, 4, 5]);
  });

  test('All fuse_breaker puzzles in LEVEL_CONFIGS have valid achievable targetLoad sums', () => {
    let checked = 0;
    for (const lvl of LEVEL_CONFIGS) {
      const holders = [...(lvl.terminals || []), ...(lvl.generators || [])];
      for (const h of holders) {
        if (h.puzzleConfig && h.puzzleConfig.type === 'fuse_breaker') {
          const { breakers, targetLoad } = h.puzzleConfig;
          assert.ok(Array.isArray(breakers) && breakers.length > 0, `Level ${lvl.id} ${h.id} has breakers`);
          assert.equal(typeof targetLoad, 'number', `Level ${lvl.id} ${h.id} has numeric targetLoad`);
          const ampValues = breakers.map((b) => b.amps);
          assert.equal(canSubsetSum(ampValues, targetLoad), true, `Level ${lvl.id} ${h.id} target ${targetLoad}A should be reachable`);
          checked += 1;
        }
      }
    }
    assert.ok(checked > 0, 'Expected at least one fuse_breaker puzzle across levels');
  });

  test('All power_routing puzzles in LEVEL_CONFIGS start incomplete and fit their grid size', () => {
    let checked = 0;
    for (const lvl of LEVEL_CONFIGS) {
      const holders = [...(lvl.terminals || []), ...(lvl.generators || [])];
      for (const h of holders) {
        if (h.puzzleConfig && h.puzzleConfig.type === 'power_routing') {
          const pc = h.puzzleConfig;
          assert.equal(pc.tiles.length, pc.rows * pc.cols, `Level ${lvl.id} ${h.id} tile count matches grid`);
          const res = PuzzleManager.evaluateRoutingGrid(pc.rows, pc.cols, pc.tiles, pc.inRow ?? 1, pc.outRow ?? 1);
          assert.equal(res.solved, false, `Level ${lvl.id} ${h.id} should not start already solved`);
          checked += 1;
        }
      }
    }
    assert.ok(checked > 0, 'Expected at least one power_routing puzzle across levels');
  });
};
