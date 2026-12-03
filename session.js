// Save and load the page state in localStorage. Never throws.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Session = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const KEY = 'foodbank-truck-estimator.v1';
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const posAll = (o, keys) => !!o && typeof o === 'object' && keys.every((k) => isNum(o[k]) && o[k] > 0);

  function defaultStorage() {
    try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; }
  }

  // Accept only data of the right shape. Anything else gives null.
  function valid(s) {
    if (!s || typeof s !== 'object') return false;
    if (s.system !== 'metric' && s.system !== 'us') return false;
    if (typeof s.truckName !== 'string') return false;
    if (!posAll(s.pallet, ['lengthCm', 'widthCm', 'maxHeightCm', 'maxKg']) || !isNum(s.pallet.tareKg) || s.pallet.tareKg < 0) return false;
    if (!posAll(s.truck, ['lengthCm', 'widthCm', 'payloadKg'])) return false;
    return Array.isArray(s.lines) && s.lines.every((l) => l && typeof l === 'object' && typeof l.food === 'string' &&
      ['cases', 'lengthCm', 'widthCm', 'heightCm', 'weightKg'].every((k) => isNum(l[k])));
  }

  function save(state, storage) {
    try {
      const st = storage === undefined ? defaultStorage() : storage;
      if (!st) return false;
      st.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) { return false; }
  }

  function load(storage) {
    try {
      const st = storage === undefined ? defaultStorage() : storage;
      if (!st) return null;
      const raw = st.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return valid(s) ? s : null;
    } catch (e) { return null; }
  }

  return { KEY, save, load };
});
