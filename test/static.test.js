const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const sources = fs.readdirSync(root).filter((f) => /\.(js|html)$/.test(f));
// Remove comments before the checks.
const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');

test('no network request: no "http" string in the page or the scripts', () => {
  for (const f of sources) assert.ok(!/http/i.test(strip(read(f))), f + ' contains "http"');
});

test('no package import: only local modules are required, no import statements', () => {
  for (const f of sources) {
    const s = strip(read(f));
    assert.ok(!/^\s*import\s/m.test(s), f + ' has an import statement');
    for (const m of s.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      assert.ok(m[1].startsWith('.') || ['fs', 'path', 'child_process'].includes(m[1]), f + ' requires ' + m[1]);
    }
  }
});

test('page fits 360 px: no fixed width above 100 percent in the CSS', () => {
  const css = (read('index.html').match(/<style>([\s\S]*?)<\/style>/) || [])[1];
  assert.ok(css, 'style block found');
  for (const m of css.matchAll(/(^|[;{\s])(min-)?width\s*:\s*([\d.]+)(%|px|rem|em|vw)/g)) {
    const bad = m[4] !== '%' || Number(m[3]) > 100;
    assert.ok(!bad, 'fixed width in CSS: ' + m[0].trim());
  }
  assert.match(css, /box-sizing:\s*border-box/);
  assert.match(read('index.html'), /name="viewport"/);
});

test('demo: prints pallets, truck count and the planted warnings, exit code 0', () => {
  const r = spawnSync(process.execPath, [path.join(root, 'demo.js')], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Demo Neighborhood Drive: 1,150 cases/);
  assert.match(r.stdout, /Pallets: \d+ \(cube bound \d+\)/);
  assert.match(r.stdout, /16 ft box truck: \d+ trucks?\./);
  assert.match(r.stdout, /26 ft box truck: \d+ trucks?/);
  assert.match(r.stdout, /PLN001/);
  assert.match(r.stdout, /PLN002/);
  assert.match(r.stdout, /LIN001/);
});

test('demo: exit code 2 for a missing input file', () => {
  const r = spawnSync(process.execPath, [path.join(root, 'demo.js'), path.join(root, 'no-such-file.csv')], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});
