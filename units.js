// Unit helpers. All math in the project is metric (cm, kg).
// A line keeps its key names in both systems. In "us" mode the length keys hold inches
// and weightKg holds pounds. Values are only converted at the edges (input and display).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Units = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CM_PER_IN = 2.54;
  const KG_PER_LB = 0.45359237;
  const round3 = (x) => Math.round(x * 1000) / 1000;

  const lengthToMetric = (v, system) => round3(system === 'us' ? v * CM_PER_IN : v);
  const lengthFromMetric = (v, system) => round3(system === 'us' ? v / CM_PER_IN : v);
  const massToMetric = (v, system) => round3(system === 'us' ? v * KG_PER_LB : v);
  const massFromMetric = (v, system) => round3(system === 'us' ? v / KG_PER_LB : v);

  function mapLines(lines, len, mass) {
    return lines.map((l) => Object.assign({}, l, {
      lengthCm: len(l.lengthCm), widthCm: len(l.widthCm), heightCm: len(l.heightCm), weightKg: mass(l.weightKg),
    }));
  }

  const toMetric = (lines, system) => mapLines(lines, (v) => lengthToMetric(v, system), (v) => massToMetric(v, system));
  const fromMetric = (lines, system) => mapLines(lines, (v) => lengthFromMetric(v, system), (v) => massFromMetric(v, system));

  return { round3, toMetric, fromMetric, lengthToMetric, lengthFromMetric, massToMetric, massFromMetric };
});
