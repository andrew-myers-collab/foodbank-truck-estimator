const test = require('node:test');
const assert = require('node:assert/strict');
const { palletsForItem } = require('../stacking');
const Units = require('../units');

const P = { lengthCm: 120, widthCm: 100, maxHeightCm: 150, maxKg: 1000, tareKg: 20 };
const item = (o) => Object.assign({ cases: 100, lengthCm: 40, widthCm: 30, heightCm: 25, weightKg: 8 }, o);

test('rotation: picks the better of the two turns', () => {
  // 50x30: straight gives 2*3=6, turned gives 4*2=8.
  assert.equal(palletsForItem(item({ lengthCm: 50, widthCm: 30, heightCm: 10 }), P).perLayer, 8);
});

test('layers: whole cases by height', () => {
  assert.equal(palletsForItem(item({ heightCm: 40 }), P).layers, 3);
});

test('weight cap: weight limits cases per pallet', () => {
  // 9 per layer x 6 layers = 54 by space; cap = floor(980 / 20) = 49.
  const r = palletsForItem(item({ weightKg: 20 }), P);
  assert.equal(r.casesPerPallet, 49);
});

test('no fit: a case too heavy or too tall gives 0 cases per pallet', () => {
  const tall = palletsForItem(item({ heightCm: 160, cases: 7 }), P);
  assert.deepEqual(tall, { perLayer: 9, layers: 0, casesPerPallet: 0, fullPallets: 0, remainderCases: 7 });
  assert.equal(palletsForItem(item({ weightKg: 1000 }), P).casesPerPallet, 0);
});

test('remainder: cases left after whole pallets', () => {
  const r = palletsForItem(item({ cases: 100 }), P);
  assert.equal(r.casesPerPallet, 54);
  assert.equal(r.fullPallets, 1);
  assert.equal(r.remainderCases, 46);
});

test('exact fit: no remainder', () => {
  const r = palletsForItem(item({ cases: 108 }), P);
  assert.equal(r.fullPallets, 2);
  assert.equal(r.remainderCases, 0);
});

test('imperial input gives the same result as metric within rounding', () => {
  const metric = [item({ lengthCm: 40, widthCm: 28, heightCm: 20, weightKg: 12 })];
  const us = Units.fromMetric(metric, 'us');
  const back = Units.toMetric(us, 'us')[0];
  assert.deepEqual(palletsForItem(back, P), palletsForItem(metric[0], P));
});

test('tall case: a case exactly as tall as the limit fits, a little taller does not', () => {
  assert.equal(palletsForItem(item({ heightCm: 150 }), P).layers, 1);
  assert.equal(palletsForItem(item({ heightCm: 150.5 }), P).casesPerPallet, 0);
});
