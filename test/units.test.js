const test = require('node:test');
const assert = require('node:assert/strict');
const Units = require('../units');

const line = { food: 'x', cases: 5, lengthCm: 25.4, widthCm: 50.8, heightCm: 12.7, weightKg: 4.5359237 };

test('toMetric converts inches and pounds and rounds to 3 decimals', () => {
  const m = Units.toMetric([{ food: 'x', cases: 1, lengthCm: 10, widthCm: 10, heightCm: 10, weightKg: 10 }], 'us')[0];
  assert.equal(m.lengthCm, 25.4);
  assert.equal(m.weightKg, 4.536);
});

test('fromMetric converts to inches and pounds and rounds to 3 decimals', () => {
  const u = Units.fromMetric([line], 'us')[0];
  assert.deepEqual([u.lengthCm, u.widthCm, u.heightCm, u.weightKg], [10, 20, 5, 10]);
});

test('metric system keeps values, rounds, and does not change the input', () => {
  const src = [Object.assign({}, line, { lengthCm: 1.23456 })];
  const m = Units.toMetric(src, 'metric')[0];
  assert.equal(m.lengthCm, 1.235);
  assert.equal(src[0].lengthCm, 1.23456);
});
