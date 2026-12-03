const test = require('node:test');
const assert = require('node:assert/strict');
const { floorPositions, loadTrucks } = require('../truck');

const FOOT = { lengthCm: 120, widthCm: 100 };
const T16 = { lengthCm: 480, widthCm: 230, payloadKg: 2500 };
const pallets = (ws) => ws.map((w, i) => ({ id: i + 1, weightKg: w }));

test('positions: best of both turns', () => {
  assert.deepEqual(floorPositions(780, 240, 120, 100), { positions: 14, turned: true });
  assert.deepEqual(floorPositions(480, 230, 120, 100), { positions: 8, turned: false });
});

test('payload limit: a truck stops filling at its weight limit', () => {
  const r = loadTrucks(pallets([400, 400, 400, 400, 400]), { lengthCm: 480, widthCm: 230, payloadKg: 1000 }, FOOT);
  assert.deepEqual(r.perTruck.map((t) => t.pallets), [2, 2, 1]);
});

test('heaviest first: sorting heavy pallets first saves a truck', () => {
  // Input order first-fit would need 4 trucks. Heaviest first needs 3.
  const r = loadTrucks(pallets([4, 4, 4, 6, 6, 6]), { lengthCm: 480, widthCm: 230, payloadKg: 10 }, FOOT);
  assert.equal(r.trucks, 3);
  assert.ok(r.perTruck.every((t) => t.weightKg === 10));
});

test('overweight pallet: PLN004 and the pallet is not loaded', () => {
  const r = loadTrucks(pallets([1020]), { lengthCm: 300, widthCm: 130, payloadKg: 700 }, FOOT);
  assert.equal(r.trucks, 0);
  assert.deepEqual(r.unloadable, [1]);
  assert.equal(r.warnings[0].code, 'PLN004');
  assert.equal(r.warnings[0].message, 'One pallet is heavier than the truck can carry.');
});

test('no-fit floor: a pallet larger than the truck floor gives PLN005', () => {
  const r = loadTrucks(pallets([100]), { lengthCm: 100, widthCm: 90, payloadKg: 1000 }, FOOT);
  assert.equal(r.positionsPerTruck, 0);
  assert.equal(r.warnings[0].code, 'PLN005');
  assert.equal(r.trucks, 0);
});

test('trips: 17 light pallets on 8 positions need 3 trips', () => {
  const r = loadTrucks(pallets(Array(17).fill(100)), T16, FOOT);
  assert.equal(r.trucks, 3);
  assert.equal(r.trips, 3);
  assert.equal(r.loaded, 17);
});
