// Page logic. The only file with DOM access besides index.html.
// State is kept in metric. The inputs show the chosen unit system and convert on each edit.
(function () {
  'use strict';
  const { Units, Plan, Csv, Session, Trucks, Foods } = window;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const DEFAULT_PALLET = { lengthCm: 120, widthCm: 100, maxHeightCm: 150, maxKg: 1000, tareKg: 20 };
  const START_LINES = [
    { food: 'Canned vegetables (case of 24 cans)', cases: 300, lengthCm: 35, widthCm: 25, heightCm: 12, weightKg: 10 },
    { food: 'Bottled water (case of 24 bottles)', cases: 150, lengthCm: 40, widthCm: 28, heightCm: 20, weightKg: 12 },
  ];

  const fresh = () => ({
    system: 'us', driveName: 'Our food drive', lines: START_LINES.map((l) => Object.assign({}, l)),
    pallet: Object.assign({}, DEFAULT_PALLET), truckName: Trucks[1].name,
    truck: { lengthCm: Trucks[1].lengthCm, widthCm: Trucks[1].widthCm, payloadKg: Trucks[1].payloadKg },
  });
  let state = fresh();
  const saved = Session.load();
  if (saved) state = Object.assign(fresh(), saved);

  const unit = () => (state.system === 'us' ? { len: 'in', mass: 'lb' } : { len: 'cm', mass: 'kg' });
  const shownLen = (cm) => Units.lengthFromMetric(cm, state.system);
  const shownMass = (kg) => Units.massFromMetric(kg, state.system);

  function numField(label, id, value, attrs) {
    return '<label>' + esc(label) + '<input type="number" inputmode="decimal" min="0" step="any" id="' + id + '" ' + (attrs || '') + ' value="' + esc(value) + '"></label>';
  }

  function renderLines() {
    const u = unit();
    $('lines').innerHTML = state.lines.map((l, i) =>
      '<div class="line"><div class="grid">' +
      '<label>Food<input type="text" data-i="' + i + '" data-k="food" value="' + esc(l.food) + '"></label>' +
      '<label>Cases<input type="number" min="0" step="1" inputmode="numeric" data-i="' + i + '" data-k="cases" value="' + esc(l.cases) + '"></label>' +
      '<label>Length (' + u.len + ')<input type="number" min="0" step="any" inputmode="decimal" data-i="' + i + '" data-k="lengthCm" value="' + shownLen(l.lengthCm) + '"></label>' +
      '<label>Width (' + u.len + ')<input type="number" min="0" step="any" inputmode="decimal" data-i="' + i + '" data-k="widthCm" value="' + shownLen(l.widthCm) + '"></label>' +
      '<label>Height (' + u.len + ')<input type="number" min="0" step="any" inputmode="decimal" data-i="' + i + '" data-k="heightCm" value="' + shownLen(l.heightCm) + '"></label>' +
      '<label>Weight (' + u.mass + ')<input type="number" min="0" step="any" inputmode="decimal" data-i="' + i + '" data-k="weightKg" value="' + shownMass(l.weightKg) + '"></label>' +
      '</div><div class="row"><button type="button" class="plain" data-del="' + i + '">Remove</button></div></div>').join('');
  }

  function renderPallet() {
    const u = unit();
    const p = state.pallet;
    $('palletFields').innerHTML =
      numField('Length (' + u.len + ')', 'pl', shownLen(p.lengthCm)) + numField('Width (' + u.len + ')', 'pw', shownLen(p.widthCm)) +
      numField('Max stack height (' + u.len + ')', 'ph', shownLen(p.maxHeightCm)) + numField('Max weight (' + u.mass + ')', 'pk', shownMass(p.maxKg)) +
      numField('Empty pallet weight (' + u.mass + ')', 'pt', shownMass(p.tareKg));
  }

  function renderTruck() {
    const u = unit();
    const t = state.truck;
    $('truckPick').innerHTML = Trucks.map((x) => '<option' + (x.name === state.truckName ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') +
      '<option' + (state.truckName === 'custom' ? ' selected' : '') + '>custom</option>';
    $('truckFields').innerHTML =
      numField('Floor length (' + u.len + ')', 'tl', shownLen(t.lengthCm)) + numField('Floor width (' + u.len + ')', 'tw', shownLen(t.widthCm)) +
      numField('Weight limit (' + u.mass + ')', 'tk', shownMass(t.payloadKg));
  }

  function renderResult() {
    const truck = { name: state.truckName, lengthCm: state.truck.lengthCm, widthCm: state.truck.widthCm, payloadKg: state.truck.payloadKg };
    let r;
    try { r = Plan.plan(state.lines, state.pallet, truck); } catch (e) {
      $('planText').innerHTML = '<p>' + esc(e.message) + '</p>'; $('warnings').innerHTML = ''; $('palletTable').innerHTML = ''; return;
    }
    $('printTitle').textContent = state.driveName + ' - plan';
    $('planText').innerHTML = r.text.map((s) => '<p>' + esc(s) + '</p>').join('');
    $('warnings').innerHTML = r.warnings.map((w) => '<div class="warn">' + esc(w.message) + ' (' + w.code + ')</div>').join('');
    const u = unit();
    $('palletTable').innerHTML = r.pallets.length
      ? '<table><thead><tr><th>#</th><th>Type</th><th>What is on it</th><th>Cases</th><th>Weight (' + u.mass + ')</th></tr></thead><tbody>' +
        r.pallets.map((p) => '<tr><td>' + p.no + '</td><td>' + p.type + '</td><td>' +
          p.contents.map((c) => esc(c.food) + ' x ' + c.cases).join('; ') + '</td><td>' + p.cases + '</td><td>' + shownMass(p.grossKg) + '</td></tr>').join('') +
        '</tbody></table>' : '';
  }

  function persist() { Session.save(state); }
  function renderAll() {
    document.querySelectorAll('input[name=system]').forEach((r) => { r.checked = r.value === state.system; });
    $('driveName').value = state.driveName;
    renderLines(); renderPallet(); renderTruck(); renderResult();
  }
  function update() { renderResult(); persist(); }

  // One handler for every input; the id or data-k says which value changed.
  const num = (el) => (el.value === '' ? NaN : Number(el.value));
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    const sys = state.system;
    if (el.dataset && el.dataset.k) {
      const l = state.lines[Number(el.dataset.i)];
      const k = el.dataset.k;
      if (k === 'food') l.food = el.value;
      else if (k === 'cases') l.cases = num(el);
      else l[k] = k === 'weightKg' ? Units.massToMetric(num(el), sys) : Units.lengthToMetric(num(el), sys);
      return update();
    }
    const len = { pl: ['pallet', 'lengthCm'], pw: ['pallet', 'widthCm'], ph: ['pallet', 'maxHeightCm'], tl: ['truck', 'lengthCm'], tw: ['truck', 'widthCm'] };
    const mass = { pk: ['pallet', 'maxKg'], pt: ['pallet', 'tareKg'], tk: ['truck', 'payloadKg'] };
    if (len[el.id]) { state[len[el.id][0]][len[el.id][1]] = Units.lengthToMetric(num(el), sys); if (el.id[0] === 't') state.truckName = 'custom'; return update(); }
    if (mass[el.id]) { state[mass[el.id][0]][mass[el.id][1]] = Units.massToMetric(num(el), sys); if (el.id === 'tk') state.truckName = 'custom'; return update(); }
    if (el.id === 'driveName') { state.driveName = el.value; return update(); }
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.name === 'system') { state.system = el.value; renderAll(); persist(); }
    if (el.id === 'truckPick') {
      const t = Trucks.find((x) => x.name === el.value);
      state.truckName = el.value;
      if (t) state.truck = { lengthCm: t.lengthCm, widthCm: t.widthCm, payloadKg: t.payloadKg };
      renderTruck(); update();
    }
  });

  document.addEventListener('click', (ev) => {
    const el = ev.target;
    if (el.dataset && el.dataset.del !== undefined) { state.lines.splice(Number(el.dataset.del), 1); renderLines(); update(); }
    if (el.id === 'addBlank') { state.lines.push({ food: 'New food', cases: 0, lengthCm: 40, widthCm: 30, heightCm: 20, weightKg: 10 }); renderLines(); update(); }
    if (el.id === 'addPreset') {
      const f = Foods[Number($('presetPick').value)];
      state.lines.push(Object.assign({ cases: 100 }, f)); renderLines(); update();
    }
    if (el.id === 'csvOut') $('csvBox').value = Csv.linesToCsv(state.lines);
    if (el.id === 'csvIn') {
      const parsed = Csv.parseCsv($('csvBox').value);
      if (parsed.length) { state.lines = parsed; renderLines(); update(); }
    }
    if (el.id === 'resetBtn') { state = fresh(); renderAll(); persist(); }
    if (el.id === 'printBtn') window.print();
  });

  $('presetPick').innerHTML = Foods.map((f, i) => '<option value="' + i + '">' + esc(f.food) + '</option>').join('');
  renderAll();
})();
