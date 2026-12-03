const test = require('node:test');
const assert = require('node:assert/strict');
const Session = require('../session');

const good = {
  system: 'metric', truckName: 'custom', truck: { lengthCm: 480, widthCm: 230, payloadKg: 2500 },
  pallet: { lengthCm: 120, widthCm: 100, maxHeightCm: 150, maxKg: 1000, tareKg: 20 },
  lines: [{ food: 'Rice', cases: 4, lengthCm: 30, widthCm: 20, heightCm: 10, weightKg: 5 }],
};
const memory = (init) => {
  const m = Object.assign({}, init);
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } };
};

test('bad data is ignored: not JSON, wrong shape, bad numbers', () => {
  assert.equal(Session.load(memory({ [Session.KEY]: '{not json' })), null);
  assert.equal(Session.load(memory({ [Session.KEY]: '{"system":"metric"}' })), null);
  assert.equal(Session.load(memory({ [Session.KEY]: JSON.stringify(Object.assign({}, good, { system: 'klingon' })) })), null);
  assert.equal(Session.load(memory({ [Session.KEY]: JSON.stringify(Object.assign({}, good, { lines: [{ food: 'x', cases: 'many' }] })) })), null);
  const st = memory();
  assert.equal(Session.save(good, st), true);
  assert.deepEqual(Session.load(st), good);
});

test('storage throws: save and load never throw', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(Session.save(good, bad), false);
  assert.equal(Session.load(bad), null);
  assert.equal(Session.save(good, null), false);
});
