// CSV in and out. Columns: food,cases,length_cm,width_cm,height_cm,weight_kg (header optional).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Csv = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const HEADER = ['food', 'cases', 'length_cm', 'width_cm', 'height_cm', 'weight_kg'];

  // Split text into records of fields. Handles quotes, doubled quotes, CRLF and LF.
  function splitRecords(text) {
    const records = [];
    let rec = [], field = '', quoted = false, row = 1, start = 1;
    const endField = () => { rec.push(field); field = ''; };
    const endRecord = () => {
      endField();
      if (!(rec.length === 1 && rec[0].trim() === '')) records.push({ fields: rec, row: start });
      rec = []; start = row;
    };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
        } else { if (c === '\n') row++; field += c; }
      } else if (c === '"' && field === '') quoted = true;
      else if (c === ',') endField();
      else if (c === '\r') { /* skip: LF ends the record */ }
      else if (c === '\n') { row++; endRecord(); }
      else field += c;
    }
    if (field !== '' || rec.length) endRecord();
    return records;
  }

  const num = (s) => (s === undefined || String(s).trim() === '' ? NaN : Number(String(s).trim()));

  // Returns an array of lines. Bad numbers stay as NaN so the plan can report them (LIN001).
  function parseCsv(text) {
    let records = splitRecords(String(text || '').replace(/^﻿/, ''));
    if (records.length) {
      const f = records[0].fields.map((s) => s.trim().toLowerCase());
      if (f[0] === 'food' || f[1] === 'cases') records = records.slice(1);
    }
    return records.map((r) => ({
      food: (r.fields[0] || '').trim(), cases: num(r.fields[1]),
      lengthCm: num(r.fields[2]), widthCm: num(r.fields[3]), heightCm: num(r.fields[4]), weightKg: num(r.fields[5]),
      row: r.row,
    }));
  }

  const q = (s) => (/[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);

  function linesToCsv(lines) {
    const rows = [HEADER.join(',')];
    for (const l of lines) {
      rows.push([q(String(l.food)), l.cases, l.lengthCm, l.widthCm, l.heightCm, l.weightKg].join(','));
    }
    return rows.join('\n') + '\n';
  }

  return { parseCsv, linesToCsv };
});
