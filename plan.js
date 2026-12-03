// Drive plan: cases -> pallets -> trucks. Pure functions, no DOM access. All values are metric.
// Warning codes: PLN001 case does not fit, PLN002 weight limits the pallet, PLN003 layer result
// far above the cube bound, PLN004/PLN005 truck limits (from truck.js), LIN001 invalid line.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./stacking'), require('./truck'));
  else root.Plan = factory(root.Stacking, root.Truck);
})(typeof self !== 'undefined' ? self : this, function (Stacking, Truck) {
  'use strict';

  const EPS = 1e-9;
  const FIELDS = [['cases', 'cases'], ['lengthCm', 'length'], ['widthCm', 'width'], ['heightCm', 'height'], ['weightKg', 'weight']];
  const round3 = (x) => Math.round(x * 1000) / 1000;
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

  // Rule 10: return a reason when the line is not usable, else null.
  function badReason(l) {
    if (!l || typeof l !== 'object') return 'the line is empty';
    if (typeof l.food !== 'string' || l.food.trim() === '') return 'the food name is empty';
    for (const [key, label] of FIELDS) {
      const v = typeof l[key] === 'string' && l[key].trim() !== '' ? Number(l[key]) : l[key];
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return label + ' must be a number greater than 0';
    }
    if (!Number.isInteger(Number(l.cases))) return 'cases must be a whole number';
    return null;
  }

  function checkPallet(p) {
    for (const [k, name] of [['lengthCm', 'Pallet length'], ['widthCm', 'Pallet width'], ['maxHeightCm', 'Pallet stack height'], ['maxKg', 'Pallet weight limit']]) {
      if (!(Number(p[k]) > 0)) throw new RangeError(name + ' must be greater than 0.');
    }
    if (!(Number(p.tareKg || 0) >= 0)) throw new RangeError('Pallet tare weight cannot be negative.');
    if (Number(p.tareKg || 0) >= Number(p.maxKg)) throw new RangeError('Pallet tare weight must be less than the weight limit.');
  }

  function plan(lines, pallet, truck, opts) {
    opts = opts || {};
    checkPallet(pallet);
    const tare = Number(pallet.tareKg) || 0;
    const warnings = [];
    const skipped = [];
    const notFit = [];
    const pallets = [];
    const layers = [];
    let casesIn = 0;
    let cubeCm3 = 0;

    (lines || []).forEach((raw, i) => {
      const reason = badReason(raw);
      const row = raw && raw.row ? raw.row : i + 1;
      if (reason) {
        const name = raw && raw.food ? ' (' + raw.food + ')' : '';
        skipped.push({ row, food: raw && raw.food ? raw.food : '', code: 'LIN001', message: 'Line ' + row + name + ' is skipped: ' + reason + '.' });
        return;
      }
      const item = { food: raw.food.trim(), cases: Number(raw.cases), lengthCm: Number(raw.lengthCm), widthCm: Number(raw.widthCm), heightCm: Number(raw.heightCm), weightKg: Number(raw.weightKg) };
      casesIn += item.cases;
      const lim = Stacking.layerLimits(item, pallet);
      // Rule 3: a case that does not fit is listed and not counted.
      if (lim.casesPerPallet < 1) {
        const why = lim.layers < 1 ? 'one case is taller than the stack limit'
          : lim.perLayer < 1 ? 'one case is larger than the pallet floor'
            : 'one case is heavier than the pallet weight limit';
        notFit.push({ food: item.food, cases: item.cases });
        warnings.push({ code: 'PLN001', message: item.food + ': ' + why + '. It is not counted.' });
        return;
      }
      cubeCm3 += item.cases * item.lengthCm * item.widthCm * item.heightCm;
      if (lim.cap < lim.spaceCases) {
        warnings.push({ code: 'PLN002', message: item.food + ': weight limits this pallet, not space.' });
      }
      // Rule 4: whole pallets.
      const res = Stacking.palletsForItem(item, pallet);
      const fullLayers = Math.ceil(res.casesPerPallet / res.perLayer - EPS);
      for (let n = 0; n < res.fullPallets; n++) {
        pallets.push({
          type: 'full', contents: [{ food: item.food, cases: res.casesPerPallet }], cases: res.casesPerPallet,
          heightCm: round3(fullLayers * item.heightCm), grossKg: round3(res.casesPerPallet * item.weightKg + tare),
        });
      }
      // Rule 5: the remainder becomes layers.
      let rem = res.remainderCases;
      while (rem > 0) {
        const n = Math.min(rem, res.perLayer, lim.cap);
        layers.push({ food: item.food, cases: n, heightCm: item.heightCm, kg: n * item.weightKg });
        rem -= n;
      }
    });

    // Rule 5: first-fit, heaviest layer first, so heavy layers sit low.
    layers.sort((a, b) => b.kg - a.kg);
    const mixed = [];
    for (const ly of layers) {
      let m = mixed.find((x) => x.height + ly.heightCm <= pallet.maxHeightCm + EPS && x.kg + ly.kg <= pallet.maxKg + EPS);
      if (!m) { m = { height: 0, kg: tare, layers: [] }; mixed.push(m); }
      m.height += ly.heightCm; m.kg += ly.kg; m.layers.push(ly);
    }
    for (const m of mixed) {
      const contents = [];
      for (const ly of m.layers) {
        const c = contents.find((x) => x.food === ly.food);
        if (c) c.cases += ly.cases; else contents.push({ food: ly.food, cases: ly.cases });
      }
      pallets.push({
        type: 'mixed', contents, cases: m.layers.reduce((s, ly) => s + ly.cases, 0),
        heightCm: round3(m.height), grossKg: round3(m.kg),
      });
    }
    pallets.forEach((p, i) => { p.no = i + 1; });

    // Rule 6: cube cross-check.
    const fill = opts.cubeFill || 0.85;
    const cubePallets = cubeCm3 > 0
      ? Math.ceil(cubeCm3 / (pallet.lengthCm * pallet.widthCm * pallet.maxHeightCm * fill) - EPS) : 0;
    if (pallets.length > cubePallets * 1.25 + EPS) {
      warnings.push({ code: 'PLN003', message: 'The layer result (' + pallets.length + ' pallets) is more than 25 percent above the quick bound (' + cubePallets + '). Tall or odd cases leave empty space.' });
    }

    const casesPlaced = pallets.reduce((s, p) => s + p.cases, 0);
    const casesNotFit = notFit.reduce((s, n) => s + n.cases, 0);
    const totals = {
      casesIn, casesPlaced, casesNotFit, fullPallets: pallets.filter((p) => p.type === 'full').length,
      mixedPallets: mixed.length, pallets: pallets.length, cubePallets,
    };

    // Rule 7: trucks.
    let truckResult = null;
    if (truck) {
      truckResult = Truck.loadTrucks(pallets.map((p) => ({ id: p.no, weightKg: p.grossKg })), truck, pallet);
      for (const w of truckResult.warnings) warnings.push(w);
    }
    for (const s of skipped) warnings.push({ code: 'LIN001', message: s.message });

    return {
      pallets, totals, notFit, skipped, truck: truckResult, trucks: truckResult ? truckResult.trucks : 0,
      trips: truckResult ? truckResult.trips : 0, warnings, text: describe(totals, truckResult, truck),
    };
  }

  // Rule 8: plain words. Percent values round up.
  function describe(totals, tr, truck) {
    const out = [];
    const head = 'You need ' + plural(totals.pallets, 'pallet') + '.';
    if (!truck || !tr || tr.trucks === 0) {
      out.push(head);
    } else {
      const spaces = tr.trucks * tr.positionsPerTruck;
      const used = tr.loaded;
      const kg = tr.perTruck.reduce((s, t) => s + t.weightKg, 0);
      const pct = Math.ceil((kg / (tr.trucks * truck.payloadKg)) * 100 - EPS);
      if (tr.trucks === 1) {
        out.push(head + ' They fit on 1 ' + truck.name + ' (' + used + ' of ' + spaces + ' floor spaces, ' + pct + ' percent of the weight limit).');
      } else {
        out.push(head + ' They need ' + plural(tr.trucks, truck.name) + ', or ' + plural(tr.trips, 'trip') + ' with one ' + truck.name +
          ' (' + used + ' of ' + spaces + ' floor spaces, ' + pct + ' percent of the weight limit).');
      }
    }
    if (tr && tr.unloadable.length) out.push(plural(tr.unloadable.length, 'pallet') + ' cannot go on this truck.');
    if (totals.casesNotFit > 0) out.push('Cases that do not fit on a pallet and are not counted: ' + totals.casesNotFit + '.');
    out.push('Quick bound by volume: ' + plural(totals.cubePallets, 'pallet') + '.');
    return out;
  }

  return { plan, describe };
});
