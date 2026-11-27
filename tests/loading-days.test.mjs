import test from 'node:test';
import assert from 'node:assert/strict';
import { loadingDays, pickupPlans } from '../skills/eye-candy-motion/assets/loading-days.mjs';

test('each pickup schedule accounts for every crate at each event', () => {
  for (const plan of Object.values(pickupPlans)) {
    for (const row of loadingDays(plan)) {
      assert.equal(row.day * 4, row.totalOutside + row.stock + row.totalShipped);
      assert.equal(row.stored + row.outside, 4);
      assert.ok(row.opening + row.stored <= plan.rackCapacity);
      assert.ok(row.shipped <= Math.min(row.opening + row.stored, plan.pickups[row.day - 1]));
    }
  }
  assert.equal(loadingDays(pickupPlans.matched).at(-1).stock, 0);
  assert.equal(loadingDays(pickupPlans.slow).at(-1).stock, 42);
});

test('a pickup after the rack fills cannot recover rejected morning arrivals', () => {
  const rows = loadingDays(pickupPlans.missed);
  assert.equal(rows[2].stock, 8);
  assert.equal(rows[3].opening, 8);
  assert.equal(rows[3].outside, 4);
  assert.equal(rows[3].stock, 4);
  assert.equal(rows.at(-1).totalOutside, 4);
});
