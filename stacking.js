// Pallet stacking for one item type. Pure functions, no DOM access. All values are metric.
// One item per layer: a layer holds only cases of the same size.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Stacking = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const fl = (x) => Math.floor(x + 1e-9);

  function need(v, name) {
    if (!(Number(v) > 0)) throw new RangeError(name + ' must be greater than 0.');
    return Number(v);
  }

  // Limits for one case type on one pallet type.
  function layerLimits(item, pallet) {
    const l = need(item.lengthCm, 'Case length');
    const w = need(item.widthCm, 'Case width');
    const h = need(item.heightCm, 'Case height');
    const kg = need(item.weightKg, 'Case weight');
    const L = need(pallet.lengthCm, 'Pallet length');
    const W = need(pallet.widthCm, 'Pallet width');
    const H = need(pallet.maxHeightCm, 'Pallet stack height');
    const maxKg = need(pallet.maxKg, 'Pallet weight limit');
    const tare = Number(pallet.tareKg) || 0;
    // Rule 1: best of the two rotations on the pallet footprint.
    const perLayer = Math.max(fl(L / l) * fl(W / w), fl(L / w) * fl(W / l));
    // Rule 2: layers by height, then a cap by weight.
    const layers = fl(H / h);
    const spaceCases = perLayer * layers;
    const cap = fl((maxKg - tare) / kg);
    return { perLayer, layers, spaceCases, cap, casesPerPallet: Math.max(0, Math.min(spaceCases, cap)) };
  }

  function palletsForItem(item, pallet) {
    const lim = layerLimits(item, pallet);
    const cases = Number(item.cases);
    if (!(cases >= 0)) throw new RangeError('Cases must be 0 or more.');
    if (lim.casesPerPallet < 1) {
      return { perLayer: lim.perLayer, layers: lim.layers, casesPerPallet: 0, fullPallets: 0, remainderCases: cases };
    }
    const fullPallets = fl(cases / lim.casesPerPallet);
    return {
      perLayer: lim.perLayer, layers: lim.layers, casesPerPallet: lim.casesPerPallet,
      fullPallets, remainderCases: cases - fullPallets * lim.casesPerPallet,
    };
  }

  return { palletsForItem, layerLimits };
});
