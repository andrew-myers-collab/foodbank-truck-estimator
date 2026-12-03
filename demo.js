// Demo: run the sample drive on a 16 ft and a 26 ft truck. Exit code 2 on a bad input file.
// Usage: node demo.js [file.csv]
const fs = require('fs');
const path = require('path');
const { parseCsv } = require('./csv');
const { plan } = require('./plan');
const trucks = require('./trucks');

const file = process.argv[2] || path.join(__dirname, 'sample-drive.csv');
let lines;
try {
  lines = parseCsv(fs.readFileSync(file, 'utf8'));
  if (!lines.length) throw new Error('no data lines');
} catch (e) {
  console.error('Cannot read the input file "' + file + '": ' + e.message);
  process.exit(2);
}

// Demo pallet. The weight limit is set so the water line is weight-limited (PLN002).
const pallet = { lengthCm: 120, widthCm: 100, maxHeightCm: 150, maxKg: 1500, tareKg: 20 };
const byName = (n) => trucks.find((t) => t.name === n);
const small = plan(lines, pallet, byName('16 ft box truck'));
const large = plan(lines, pallet, byName('26 ft box truck'));
const fmt = (n) => n.toLocaleString('en-US');
const truckLine = (r, t) => {
  const n = r.truck.trucks;
  const base = t.name + ': ' + n + (n === 1 ? ' truck' : ' trucks');
  if (n !== 1) return base + '.';
  const pct = Math.ceil((r.truck.perTruck[0].weightKg / t.payloadKg) * 100 - 1e-9);
  return base + ' (' + r.truck.loaded + ' of ' + r.truck.positionsPerTruck + ' floor spaces, ' + pct + ' percent of weight limit).';
};

const name = path.basename(file) === 'sample-drive.csv' ? 'Demo Neighborhood Drive' : path.basename(file);
console.log(name + ': ' + fmt(small.totals.casesIn) + ' cases');
console.log('Pallets: ' + small.totals.pallets + ' (cube bound ' + small.totals.cubePallets + ')');
console.log(truckLine(small, byName('16 ft box truck')) + ' ' + truckLine(large, byName('26 ft box truck')));
for (const w of small.warnings) {
  if (w.code.startsWith('PLN') && w.code !== 'PLN004') console.log('Warning: ' + w.message + ' [' + w.code + ']');
}
for (const s of small.skipped) console.log('Skipped: ' + s.message + ' [' + s.code + ']');
