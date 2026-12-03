const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv, linesToCsv } = require('../csv');

test('quotes: commas and doubled quotes inside a field', () => {
  const l = parseCsv('food,cases,length_cm,width_cm,height_cm,weight_kg\n"Beans, canned ""big""",10,30,20,10,5\n');
  assert.equal(l.length, 1);
  assert.equal(l[0].food, 'Beans, canned "big"');
  assert.equal(l[0].cases, 10);
});

test('header is optional', () => {
  const a = parseCsv('Rice,4,30,20,10,5\n');
  const b = parseCsv('food,cases,length_cm,width_cm,height_cm,weight_kg\nRice,4,30,20,10,5\n');
  assert.equal(a.length, 1);
  assert.equal(b.length, 1);
  assert.equal(a[0].weightKg, 5);
});

test('CRLF line ends and blank lines', () => {
  const l = parseCsv('Rice,4,30,20,10,5\r\n\r\nBeans,2,30,20,10,5\r\n');
  assert.deepEqual(l.map((x) => x.food), ['Rice', 'Beans']);
});

test('round trip: lines out and back in are equal, bad numbers stay NaN', () => {
  const lines = [{ food: 'A, "b"', cases: 3, lengthCm: 1.5, widthCm: 2, heightCm: 3, weightKg: 4 }];
  const back = parseCsv(linesToCsv(lines))[0];
  for (const k of Object.keys(lines[0])) assert.equal(back[k], lines[0][k]);
  assert.ok(Number.isNaN(parseCsv('Rice,abc,1,1,1,1')[0].cases));
});
