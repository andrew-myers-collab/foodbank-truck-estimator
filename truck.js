// Truck load estimate. Pure functions, no DOM access. All values are metric.
// Pallets stay on the floor: no stacking of pallets.
// Design follows the sibling pallet-wave-estimator: best-of-two-turns floor count,
// heaviest pallet first. Simplified: one level, no stacking mode.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Truck = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const EPS = 1e-9;
  const fl = (x) => Math.floor(x + EPS);
  const round1 = (x) => Math.round(x * 10) / 10;

  // Floor positions: best of the two ways to turn the pallet.
  function floorPositions(truckL, truckW, palletL, palletW) {
    const a = fl(truckL / palletL) * fl(truckW / palletW);
    const b = fl(truckL / palletW) * fl(truckW / palletL);
    return b > a ? { positions: b, turned: true } : { positions: a, turned: false };
  }

  // pallets: [{id, weightKg}] where weightKg is the gross weight (cargo plus tare).
  // truck: {lengthCm, widthCm, payloadKg}. footprint: {lengthCm, widthCm}.
  function loadTrucks(pallets, truck, footprint) {
    for (const [v, name] of [[truck.lengthCm, 'Truck length'], [truck.widthCm, 'Truck width'], [truck.payloadKg, 'Truck payload'],
      [footprint.lengthCm, 'Pallet length'], [footprint.widthCm, 'Pallet width']]) {
      if (!(Number(v) > 0)) throw new RangeError(name + ' must be greater than 0.');
    }
    const payload = Number(truck.payloadKg);
    const layout = floorPositions(Number(truck.lengthCm), Number(truck.widthCm), Number(footprint.lengthCm), Number(footprint.widthCm));
    const result = { positionsPerTruck: layout.positions, turned: layout.turned, trucks: 0, trips: 0, loaded: 0, unloadable: [], perTruck: [], warnings: [] };
    if (!pallets.length) return result;
    if (layout.positions < 1) {
      result.unloadable = pallets.map((p) => p.id);
      result.warnings.push({ code: 'PLN005', message: 'The pallet does not fit on the truck floor.' });
      return result;
    }
    const bins = [];
    const sorted = pallets.slice().sort((a, b) => b.weightKg - a.weightKg); // stable: ties keep input order
    for (const p of sorted) {
      if (p.weightKg > payload + EPS) { result.unloadable.push(p.id); continue; }
      let bin = bins.find((b) => b.ids.length < layout.positions && b.weight + p.weightKg <= payload + EPS);
      if (!bin) { bin = { ids: [], weight: 0 }; bins.push(bin); }
      bin.ids.push(p.id); bin.weight += p.weightKg;
    }
    if (result.unloadable.length) {
      result.warnings.push({ code: 'PLN004', message: 'One pallet is heavier than the truck can carry.' });
    }
    result.trucks = bins.length;
    result.trips = bins.length; // one vehicle makes one trip for each load
    result.loaded = bins.reduce((s, b) => s + b.ids.length, 0);
    result.perTruck = bins.map((b, i) => ({
      truck: i + 1, pallets: b.ids.length, ids: b.ids, weightKg: Math.round(b.weight * 1000) / 1000,
      positionFillPct: round1((b.ids.length / layout.positions) * 100),
      weightFillPct: round1((b.weight / payload) * 100),
    }));
    return result;
  }

  return { floorPositions, loadTrucks };
});
