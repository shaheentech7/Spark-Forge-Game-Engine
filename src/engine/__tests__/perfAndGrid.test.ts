import test from "node:test";
import assert from "node:assert/strict";
import {
  ObjectPool,
  clampFrameDelta,
  createAutoFpsTracker,
  evaluateAutoQualityDowngrade,
} from "../perfUtils";
import { SpatialBoxItem, SpatialGrid2D } from "../spatialGrid";

test("ObjectPool reuses released instances and respects maxCapacity", () => {
  let created = 0;
  const pool = new ObjectPool<{ x: number }>(
    () => {
      created++;
      return { x: 0 };
    },
    (item) => {
      item.x = 0;
    },
    2,
  );

  const a = pool.acquire();
  a.x = 42;
  pool.release(a);
  assert.equal(pool.size(), 1);

  const b = pool.acquire();
  assert.equal(b, a);
  assert.equal(b.x, 0);
  assert.equal(created, 1);

  const c = pool.acquire();
  const d = pool.acquire();
  pool.release(b);
  pool.release(c);
  pool.release(d);
  assert.equal(pool.size(), 2);
});

test("SpatialGrid2D finds overlapping boxes and avoids duplicates", () => {
  const grid = new SpatialGrid2D<SpatialBoxItem>(120);
  const hero: SpatialBoxItem = { id: "hero", x: 118, y: 118, width: 40, height: 40, scaleX: 1, scaleY: 1 };
  const farCoin: SpatialBoxItem = { id: "far", x: 900, y: 900, width: 30, height: 30, scaleX: 1, scaleY: 1 };
  grid.rebuild([hero, farCoin]);

  const found = grid.queryBox(120, 120, 32, 32);
  assert.equal(found.length, 1);
  assert.equal(found[0].id, "hero");
});

test("evaluateAutoQualityDowngrade steps down only after sustained low real FPS", () => {
  const tracker = createAutoFpsTracker();
  assert.equal(evaluateAutoQualityDowngrade(tracker, "high", 28, 1500, 1500), null);
  assert.equal(evaluateAutoQualityDowngrade(tracker, "high", 55, 500, 2000), null);
  assert.equal(evaluateAutoQualityDowngrade(tracker, "high", 26, 1600, 3600), null);
  assert.equal(evaluateAutoQualityDowngrade(tracker, "high", 26, 1500, 5100), "medium");

  // Ignored on software WebGL
  assert.equal(
    evaluateAutoQualityDowngrade(tracker, "high", 10, 5000, 12000, { isSoftwareGl: true }),
    null,
  );
});

test("clampFrameDelta guards invalid and oversized deltas", () => {
  assert.equal(clampFrameDelta(-1), 0.016);
  assert.equal(clampFrameDelta(Number.NaN), 0.016);
  assert.equal(clampFrameDelta(0.25, 0.05), 0.05);
  assert.equal(clampFrameDelta(0.016, 0.05), 0.016);
});
