const test = require('node:test');
const assert = require('node:assert/strict');
const { plan } = require('../plan');

const P = { lengthCm: 120, widthCm: 100, maxHeightCm: 150, maxKg: 1000, tareKg: 20 };
const T16 = { name: '16 ft box truck', lengthCm: 480, widthCm: 230, payloadKg: 2500 };
const pasta = (o) => Object.assign({ food: 'Pasta', cases: 54, lengthCm: 40, widthCm: 30, heightCm: 25, weightKg: 8 }, o);
const cereal = (o) => Object.assign({ food: 'Cereal', cases: 36, lengthCm: 36, widthCm: 28, heightCm: 32, weightKg: 5 }, o);

test('full pallets: whole pallets only, no mixed pallet', () => {
  const r = plan([pasta({ cases: 108 })], P);
  assert.equal(r.totals.fullPallets, 2);
  assert.equal(r.totals.mixedPallets, 0);
  assert.equal(r.pallets[0].grossKg, 54 * 8 + 20);
});

test('remainder first-fit: two small remainders share one mixed pallet', () => {
  const r = plan([pasta({ cases: 9 }), cereal({ cases: 9 })], P);
  assert.equal(r.totals.pallets, 1);
  assert.equal(r.pallets[0].type, 'mixed');
  assert.equal(r.pallets[0].cases, 18);
});

test('heaviest layer low: the heavy layer comes first even when listed second', () => {
  const r = plan([cereal({ cases: 9 }), pasta({ cases: 9 })], P);
  assert.equal(r.pallets[0].contents[0].food, 'Pasta');
});

test('mixed height limit: layers that do not fit under the limit start a new pallet', () => {
  const big = (food) => ({ food, cases: 5, lengthCm: 50, widthCm: 40, heightCm: 80, weightKg: 5 });
  const r = plan([big('A'), big('B'), big('C')], P);
  assert.equal(r.totals.mixedPallets, 3);
  assert.ok(r.pallets.every((p) => p.heightCm <= 150));
});

test('cube bound: ceil of volume over usable pallet volume', () => {
  // 100 cases x 30000 cm3 = 3,000,000. Usable = 120*100*150*0.85 = 1,530,000. Bound = 2.
  const r = plan([pasta({ cases: 100 })], P);
  assert.equal(r.totals.cubePallets, 2);
  assert.equal(r.totals.pallets, 2);
  assert.ok(!r.warnings.some((w) => w.code === 'PLN003'));
});

test('PLN003: layer result more than 25 percent above the bound', () => {
  // 70x60x80 cm: 2 per pallet. 10 cases need 5 pallets. Bound is 3.
  const r = plan([{ food: 'Odd', cases: 10, lengthCm: 70, widthCm: 60, heightCm: 80, weightKg: 10 }], P);
  assert.equal(r.totals.pallets, 5);
  assert.equal(r.totals.cubePallets, 3);
  assert.ok(r.warnings.some((w) => w.code === 'PLN003'));
});

test('PLN002: weight limits the pallet, not space', () => {
  const r = plan([pasta({ cases: 100, weightKg: 20 })], P);
  assert.ok(r.warnings.some((w) => w.code === 'PLN002' && /weight limits this pallet, not space/.test(w.message)));
});

test('PLN001: a case taller than the stack limit is listed and not counted', () => {
  const r = plan([pasta({ food: 'Tall Crate', heightCm: 160, cases: 12 })], P);
  assert.equal(r.totals.pallets, 0);
  assert.equal(r.totals.casesNotFit, 12);
  assert.ok(r.warnings.some((w) => w.code === 'PLN001' && /Tall Crate/.test(w.message)));
});

test('empty input: zero pallets, no trucks, no throw', () => {
  const r = plan([], P, T16);
  assert.equal(r.totals.pallets, 0);
  assert.equal(r.trucks, 0);
  assert.equal(r.text[0], 'You need 0 pallets.');
});

test('invalid line: negative, zero and non-number lines are skipped with LIN001', () => {
  const r = plan([pasta({ cases: -5 }), pasta({ cases: 0 }), pasta({ cases: NaN }), pasta({ widthCm: 'abc' }), pasta({ cases: 54 })], P);
  assert.equal(r.skipped.length, 4);
  assert.ok(r.skipped.every((s) => s.code === 'LIN001'));
  assert.equal(r.totals.casesIn, 54);
  assert.equal(r.totals.pallets, 1);
});

test('totals reconcile: cases in = cases placed + cases not fit', () => {
  const lines = [pasta({ cases: 130 }), cereal({ cases: 77 }), pasta({ food: 'Tall', heightCm: 200, cases: 15 }),
    { food: 'Water', cases: 61, lengthCm: 40, widthCm: 28, heightCm: 20, weightKg: 24 }, pasta({ cases: -1 })];
  const r = plan(lines, P, T16);
  const placed = r.pallets.reduce((s, p) => s + p.cases, 0);
  assert.equal(r.totals.casesIn, 130 + 77 + 15 + 61);
  assert.equal(r.totals.casesPlaced, placed);
  assert.equal(r.totals.casesIn, placed + r.totals.casesNotFit);
  const byContents = r.pallets.reduce((s, p) => s + p.contents.reduce((a, c) => a + c.cases, 0), 0);
  assert.equal(byContents, placed);
});

test('plain text: pallets, truck, floor spaces and weight percent (rounded up)', () => {
  const r = plan([cereal({ cases: 216 })], P, T16);
  assert.equal(r.text[0], 'You need 6 pallets. They fit on 1 16 ft box truck (6 of 8 floor spaces, 48 percent of the weight limit).');
});

test('plan rejects a bad pallet definition', () => {
  assert.throws(() => plan([pasta()], Object.assign({}, P, { lengthCm: 0 })), RangeError);
});
