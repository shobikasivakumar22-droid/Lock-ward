/* Unit tests for LW.CollisionSystem */
'use strict';

module.exports = function registerCollisionTests(test, LW, assert) {
  const { CollisionSystem } = LW;

  test('circleRect detects overlap and misses accurately', () => {
    const wall = { x: 100, y: 100, w: 60, h: 40 };
    assert.equal(CollisionSystem.circleRect(92, 120, 10, wall), true);
    assert.equal(CollisionSystem.circleRect(85, 120, 10, wall), false);
    assert.equal(CollisionSystem.circleRect(130, 120, 10, wall), true);
  });

  test('resolveCircleRect pushes circle cleanly outside rectangle from edge and deep inside', () => {
    const wall = { x: 100, y: 100, w: 80, h: 80 };

    const nearLeft = { x: 96, y: 140, radius: 15 };
    CollisionSystem.resolveCircleRect(nearLeft, wall);
    assert.equal(nearLeft.x, 85);
    assert.equal(nearLeft.y, 140);

    // Center inside near top edge pushes out upward
    const insideTop = { x: 140, y: 105, radius: 15 };
    CollisionSystem.resolveCircleRect(insideTop, wall);
    assert.equal(insideTop.y, 85);
  });

  test('segmentDist and segmentCircle measure laser line intersections', () => {
    assert.equal(CollisionSystem.segmentDist(0, 0, 100, 0, 50, 12), 12);
    assert.equal(CollisionSystem.segmentDist(0, 0, 100, 0, 110, 0), 10);
    assert.equal(CollisionSystem.segmentCircle(0, 0, 100, 0, 50, 10, 12), true);
    assert.equal(CollisionSystem.segmentCircle(0, 0, 100, 0, 50, 20, 12), false);
  });

  test('moveWithCollision slides along adjacent corner walls without overlapping either solid', () => {
    const solids = [
      { x: 200, y: 100, w: 40, h: 100 },
      { x: 100, y: 200, w: 140, h: 40 }
    ];
    const entity = { x: 185, y: 185, radius: 15 };
    CollisionSystem.moveWithCollision(entity, 12, 12, solids, 800, 600);

    for (const s of solids) {
      assert.equal(CollisionSystem.circleRect(entity.x, entity.y, entity.radius - 0.01, s), false);
    }
    assert.ok(entity.x >= entity.radius && entity.x <= 800 - entity.radius);
    assert.ok(entity.y >= entity.radius && entity.y <= 600 - entity.radius);
  });
};
